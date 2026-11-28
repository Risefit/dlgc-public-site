'use server';

import { requireStaff, refusal } from '@/lib/staff';
import { logSupabaseProblem } from '@/lib/supabase/admin';
import { DEPOSIT_KEPT_DAYS, OFFER_DAYS, courseRuns, money, runByKey } from '@/content/courses';
import { NoRoom, isUuid, todayAtClub } from '@/lib/fly';
import { newPlaceToken, offerUntil, releaseCoursePlaces, takePlaces, type Place } from '@/lib/courses';
import { sendOfferEmail, sendPlaceCancelledEmail } from '@/lib/course-mail';
import { mailReady, siteAddress } from '@/lib/mail';
import type { Outcome } from './actions';

/**
 * THE COURSES, FOR STAFF — who is booked on each course, who is waiting, and
 * the few things the office does about them: cancel a place, offer a freed
 * place to the next person waiting, take a name off the list, and enter a
 * booking the office took itself.
 *
 * Every action here begins with requireStaff(). The names, email addresses
 * and telephone numbers are customers' and are shown only on the office
 * page. None of it is written to a log.
 *
 * NO MONEY MOVES HERE. Cancelling a place does not refund the deposit: a
 * refund is made by the club in its Stripe account. The page says, for each
 * cancellation, whether the booking terms make the deposit refundable.
 */

export type CoursePerson = {
  id: string;
  name: string;
  under18: boolean;
  buyer: string | null;
  email: string | null;
  phone: string | null;
  status: Place['status'];
  demo: boolean;
  orderRef: string | null;
  /** true when a deposit was paid online for this place */
  paid: boolean;
  note: string | null;
  at: string;
  until: string | null;
  /** the person's own link, for staff to pass on when email is not set up */
  link: string;
};
export type CourseList = {
  key: string;
  name: string;
  label: string;
  start: string;
  places: number;
  /** days from today until the course starts (negative once it has) */
  daysToStart: number;
  booked: CoursePerson[];
  offered: CoursePerson[];
  waiting: CoursePerson[];
  /** being paid for right now */
  held: number;
  cancelled: CoursePerson[];
};
export type CoursesData = { ready: boolean; mail: boolean; deposit: string; keptDays: number; offerDays: number; courses: CourseList[] };

const refuse = (e: unknown): Outcome => ({ ok: false, message: refusal(e, 'The courses list') });
const line = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const daysUntil = (day: string) => Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${todayAtClub()}T12:00:00Z`)) / 86_400_000);
const denied = (e: unknown) => e instanceof Error && /not-(allowed|configured)/.test(e.message);

export async function loadCourses(): Promise<CoursesData> {
  const runs = courseRuns();
  const empty: CoursesData = { ready: false, mail: mailReady(), deposit: money(runs[0]?.depositPence ?? 0), keptDays: DEPOSIT_KEPT_DAYS, offerDays: OFFER_DAYS, courses: [] };
  try {
    const { admin } = await requireStaff();
    await releaseCoursePlaces(admin);
    const { data, error } = await admin.from('course_places').select('*').order('created_at', { ascending: true }).order('id', { ascending: true }).limit(3000);
    if (error) return empty;
    const rows = (data ?? []) as Place[];
    const orderIds = [...new Set(rows.map((r) => r.order_id).filter(Boolean))] as string[];
    const { data: orders } = orderIds.length ? await admin.from('fly_orders').select('id, ref, status').in('id', orderIds) : { data: [] as never[] };
    const orderOf = new Map((orders ?? []).map((o) => [o.id as string, { ref: o.ref as string, paid: o.status === 'paid' }]));
    const at = siteAddress();
    const person = (p: Place): CoursePerson => ({
      id: p.id,
      name: p.for_name,
      under18: p.under18,
      buyer: p.buyer_name,
      email: p.email,
      phone: p.phone,
      status: p.status,
      demo: p.demo,
      orderRef: p.order_id ? (orderOf.get(p.order_id)?.ref ?? null) : null,
      paid: p.order_id ? orderOf.get(p.order_id)?.paid === true : false,
      note: p.note,
      at: p.booked_at ?? p.created_at,
      until: p.held_until,
      link: `${at}/courses/place/${p.token}`,
    });
    return {
      ...empty,
      ready: true,
      courses: runs.map((r) => {
        const mine = rows.filter((p) => p.course === r.key);
        return {
          key: r.key,
          name: r.name,
          label: r.label,
          start: r.start,
          places: r.places,
          daysToStart: daysUntil(r.start),
          booked: mine.filter((p) => p.status === 'booked').map(person),
          offered: mine.filter((p) => p.status === 'offered').map(person),
          waiting: mine.filter((p) => p.status === 'waiting').map(person),
          held: mine.filter((p) => p.status === 'held').length,
          // Only places that were once booked: a hold that ran out is not worth showing.
          cancelled: mine.filter((p) => p.status === 'cancelled' && p.booked_at).map(person),
        };
      }),
    };
  } catch {
    return empty;
  }
}

async function getPlace(admin: Awaited<ReturnType<typeof requireStaff>>['admin'], id: unknown): Promise<Place | null> {
  if (!isUuid(id)) return null;
  const { data } = await admin.from('course_places').select('*').eq('id', id).maybeSingle();
  return (data as Place | null) ?? null;
}

/**
 * CANCEL A BOOKED PLACE — because the person asked, or cannot come. The seat
 * is freed. The person is emailed, if email is set up. The deposit is NOT
 * refunded from here: the answer says whether the terms make it refundable,
 * and the refund itself is made in the club's Stripe account.
 */
export async function cancelCoursePlace(id: string): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    const p = await getPlace(admin, id);
    const run = p ? runByKey(p.course) : undefined;
    if (!p || !run || p.status !== 'booked') return { ok: false, message: 'That place could not be found. Reload the page.' };
    const { data, error } = await admin.from('course_places').update({ status: 'cancelled', seat: null, held_until: null, cancelled_at: new Date().toISOString(), changed_by: me.id }).eq('id', p.id).eq('status', 'booked').select('id');
    if (error) throw new Error(error.message);
    if (!data?.length) return { ok: false, message: 'That place has just changed. Reload the page.' };
    const days = daysUntil(run.start);
    const emailed = await sendPlaceCancelledEmail(p, days).catch(() => false);
    const money_ =
      !p.order_id || p.demo
        ? 'No deposit was paid online for it.'
        : days >= DEPOSIT_KEPT_DAYS
          ? `The course starts in ${days} days, so under the terms the ${money(run.depositPence)} deposit is refundable: refund it in the club’s Stripe account.`
          : `The course starts in fewer than ${DEPOSIT_KEPT_DAYS} days, so under the terms the ${money(run.depositPence)} deposit is kept.`;
    return { ok: true, message: `${p.for_name}’s place is cancelled and free again${emailed ? ', and they have been emailed' : ''}. ${money_}` };
  } catch (e) {
    if (denied(e)) return refuse(e);
    logSupabaseProblem('courses, cancelling a place', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: 'The place could not be cancelled. Try again.' };
  }
}

/**
 * OFFER A FREE PLACE TO SOMEBODY ON THE WAITING LIST. The place is kept for
 * them for OFFER_DAYS days and they are emailed a link to pay the deposit.
 * Without email, the answer carries the link for the office to pass on.
 * (The rare person on the list who has ALREADY paid a deposit, because the
 * course filled while they were paying, is booked straight in instead.)
 */
export async function offerCoursePlace(id: string): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    const p = await getPlace(admin, id);
    const run = p ? runByKey(p.course) : undefined;
    if (!p || !run || p.status !== 'waiting') return { ok: false, message: 'That name is no longer on the waiting list. Reload the page.' };
    if (run.start <= todayAtClub()) return { ok: false, message: 'That course has already started.' };
    // Somebody whose deposit arrived after the course filled has paid already: they are booked, not asked to pay again.
    const { data: paidOrder } = p.order_id ? await admin.from('fly_orders').select('id').eq('id', p.order_id).eq('status', 'paid').maybeSingle() : { data: null };
    if (paidOrder) {
      await takePlaces(
        admin,
        run,
        1,
        async (seat) => {
          const { data, error } = await admin.from('course_places').update({ status: 'booked', seat, held_until: null, booked_at: new Date().toISOString(), note: null, changed_by: me.id }).eq('id', p.id).eq('status', 'waiting').select('id');
          if (error) {
            if (error.code === '23505') return 'taken';
            throw new Error(error.message);
          }
          if (!data?.length) throw new NoRoom('That name has just changed. Reload the page.');
          return 'ok';
        },
        async () => {},
      );
      return { ok: true, message: `${p.for_name} had already paid a deposit, so they are now booked on the course. They have not been emailed: please let them know.` };
    }
    const until = offerUntil();
    await takePlaces(
      admin,
      run,
      1,
      async (seat) => {
        const { data, error } = await admin.from('course_places').update({ status: 'offered', seat, held_until: until, order_id: null, note: null, changed_by: me.id }).eq('id', p.id).eq('status', 'waiting').select('id');
        if (error) {
          if (error.code === '23505') return 'taken';
          throw new Error(error.message);
        }
        if (!data?.length) throw new NoRoom('That name has just changed. Reload the page.');
        return 'ok';
      },
      async () => {},
    );
    const emailed = await sendOfferEmail({ ...p, status: 'offered', held_until: until }).catch(() => false);
    const by = new Date(until).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
    return emailed
      ? { ok: true, message: `A place is kept for ${p.for_name} until the end of ${by}, and they have been emailed the link to pay the deposit.` }
      : { ok: true, message: `A place is kept for ${p.for_name} until the end of ${by}. They could not be emailed, so send them this link to pay the deposit:`, codes: [`${siteAddress()}/courses/place/${p.token}`] };
  } catch (e) {
    if (denied(e)) return refuse(e);
    if (e instanceof NoRoom) return { ok: false, message: /changed/.test(e.message) ? e.message : 'There is no free place on that course to offer.' };
    logSupabaseProblem('courses, offering a place', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: 'The place could not be offered. Try again.' };
  }
}

/** TAKE AN OFFER BACK: the place is free again and the person returns to their spot on the waiting list. */
export async function withdrawCourseOffer(id: string): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    const p = await getPlace(admin, id);
    if (!p || p.status !== 'offered') return { ok: false, message: 'That offer is no longer open. Reload the page.' };
    const { data, error } = await admin.from('course_places').update({ status: 'waiting', seat: null, held_until: null, changed_by: me.id }).eq('id', p.id).eq('status', 'offered').select('id');
    if (error) throw new Error(error.message);
    if (!data?.length) return { ok: false, message: 'That offer has just changed. Reload the page.' };
    return { ok: true, message: `The offer is withdrawn. ${p.for_name} is back on the waiting list in the same position. They have not been told.` };
  } catch (e) {
    if (denied(e)) return refuse(e);
    return { ok: false, message: 'The offer could not be withdrawn. Try again.' };
  }
}

/** TAKE A NAME OFF A WAITING LIST. */
export async function removeFromWaitingList(id: string): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    const p = await getPlace(admin, id);
    if (!p || p.status !== 'waiting') return { ok: false, message: 'That name is no longer on the waiting list. Reload the page.' };
    const { data, error } = await admin.from('course_places').update({ status: 'cancelled', cancelled_at: new Date().toISOString(), note: 'Taken off the waiting list by the office.', changed_by: me.id }).eq('id', p.id).eq('status', 'waiting').select('id');
    if (error) throw new Error(error.message);
    if (!data?.length) return { ok: false, message: 'That name has just changed. Reload the page.' };
    return { ok: true, message: `${p.for_name} is off the waiting list. They have not been told.` };
  } catch (e) {
    if (denied(e)) return refuse(e);
    return { ok: false, message: 'That could not be done. Try again.' };
  }
}

/**
 * ENTER A BOOKING THE OFFICE TOOK ITSELF — by telephone, or before the
 * website took bookings. It takes one of the course's places, so the website
 * cannot sell it again. No money is involved here; the note says how it was
 * paid for.
 */
export async function addCoursePlace(input: { run: string; name: string; email?: string; phone?: string; note: string }): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    const run = runByKey(input?.run);
    const name = line(input?.name, 120);
    const email = line(input?.email, 254).toLowerCase();
    const phone = line(input?.phone, 40);
    const note = line(input?.note, 300);
    if (!run) return { ok: false, message: 'Please choose the course.' };
    if (name.length < 2) return { ok: false, message: 'Please give the name of the person coming.' };
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, message: 'Please check the email address, or leave it empty.' };
    if (note.length < 3) return { ok: false, message: 'Please say how it was booked: for example "Deposit paid by telephone, 3 December".' };
    await takePlaces(
      admin,
      run,
      1,
      async (seat) => {
        const { error } = await admin.from('course_places').insert({ token: newPlaceToken(), course: run.key, for_name: name, buyer_name: name, email: email || null, phone: phone || null, status: 'booked', seat, booked_at: new Date().toISOString(), note, changed_by: me.id });
        if (!error) return 'ok';
        if (error.code === '23505') return 'taken';
        throw new Error(error.message);
      },
      async () => {},
    );
    return { ok: true, message: `${name} has a place on ${run.name}, ${run.label}. The website now has one place fewer to sell.` };
  } catch (e) {
    if (denied(e)) return refuse(e);
    if (e instanceof NoRoom) return { ok: false, message: 'That course is full. Cancel a place first, or the person can join the waiting list on the website.' };
    logSupabaseProblem('courses, entering a booking', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: 'The booking could not be entered. If courses have never worked here, run supabase/setup.sql.' };
  }
}
