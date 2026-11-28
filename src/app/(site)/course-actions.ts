'use server';

import { adminClient, logSupabaseProblem } from '@/lib/supabase/admin';
import { COURSE_PLACES, runByKey, type CourseRun } from '@/content/courses';
import { NoRoom, getOrder, newOrderRef, todayAtClub } from '@/lib/fly';
import { courseStates, holdUntil, newPlaceToken, placeByToken, takePlaces, waitingPosition } from '@/lib/courses';
import { CLOSED, TRY_AGAIN, checkBuyer, line, notTooMany, toPayment } from '@/lib/checkout';
import { confirmFromStripe } from '@/lib/fly-orders';
import { getCheckout, stripeReady } from '@/lib/stripe';
import { sendWaitingEmail } from '@/lib/course-mail';

/**
 * WHAT A VISITOR CAN DO ABOUT A COURSE — book places and pay the deposit,
 * join the waiting list of a full course, come off it, and take up a place
 * offered from it.
 *
 * THESE ARE OPEN TO THE WHOLE INTERNET. Nobody is signed in, so each one
 * trusts nothing it is sent:
 *   - which courses exist, their dates, the deposit and the number of places
 *     come from src/content/courses.ts — a browser never says what something
 *     costs or how many places there are;
 *   - a place is only ever given by the database, which refuses a place that
 *     is taken (src/lib/courses.ts);
 *   - a place on the waiting list is acted on only by somebody who has its
 *     link, which is long and random;
 *   - a place is only booked after Stripe confirms the deposit
 *     (src/lib/fly-orders.ts), or on the stand-in page while there is no
 *     Stripe account.
 *
 * Nothing a visitor types is written to a log.
 */

export type Started = { ok: true; go: string } | { ok: false; message: string };

export type CourseNumbers = { ready: boolean; runs: { key: string; left: number; waiting: number; canBook: boolean; started: boolean }[] };

/** How each course stands: places left and how many are waiting. Numbers only, for the pages to show. */
export async function coursePlaces(): Promise<CourseNumbers> {
  const admin = adminClient();
  if (!admin) return { ready: false, runs: [] };
  try {
    return { ready: true, runs: [...(await courseStates(admin)).values()] };
  } catch {
    return { ready: false, runs: [] };
  }
}

/** The most names one course's waiting list will hold. */
const WAITING_MOST = 40;

type Person = { name: string; under18: boolean };
type Checked = { ok: true; run: CourseRun; people: Person[] } | { ok: false; message: string };

/** The course, and who is coming, as far as a browser can be believed about either. */
function checkPeople(raw: Record<string, unknown>): Checked {
  const run = runByKey(raw.run);
  if (!run) return { ok: false, message: 'That course could not be found. Reload the page.' };
  if (run.start <= todayAtClub()) return { ok: false, message: 'That course has already started, so it cannot be booked online.' };
  const list = Array.isArray(raw.people) ? raw.people : [];
  if (list.length < 1 || list.length > COURSE_PLACES) return { ok: false, message: `Please book between 1 and ${COURSE_PLACES} places.` };
  const people: Person[] = [];
  for (const p of list) {
    const name = line((p as { name?: unknown })?.name, 120);
    if (name.length < 2 || name.length > 120) return { ok: false, message: list.length === 1 ? 'Please give the name of the person coming.' : 'Please give the name of each person coming.' };
    people.push({ name, under18: (p as { under18?: unknown })?.under18 === true });
  }
  if (people.some((p) => p.under18) && raw.consent !== true) return { ok: false, message: 'Anybody under 18 needs a parent or guardian’s consent. Please tick the box to say they have it.' };
  return { ok: true, run, people };
}

const missing = (e: unknown) => e instanceof Error && /course_places|fly_|schema cache|does not exist/.test(e.message);

/** BOOK PLACES ON A COURSE: keep the places, then go and pay the deposit. */
export async function startCourseOrder(input: Record<string, unknown>): Promise<Started> {
  const admin = adminClient();
  if (!admin) return { ok: false, message: CLOSED };
  const raw = input && typeof input === 'object' ? input : {};
  const who = checkBuyer(raw);
  if (!who.ok) return who;
  const got = checkPeople(raw);
  if (!got.ok) return got;
  const { run, people } = got;
  if (raw.criteria !== true) return { ok: false, message: 'Please confirm that everybody coming meets the criteria for the course.' };
  if (raw.terms !== true) return { ok: false, message: 'Please tick the box to say you have read how the deposit works.' };

  let orderId: string | null = null;
  try {
    if (!(await notTooMany(admin, who.buyer.email))) return { ok: false, message: 'You have several bookings part-way through. Finish one, or wait half an hour and try again.' };
    // People already waiting come first: a place is not sold past them.
    const state = (await courseStates(admin)).get(run.key);
    if (state && state.waiting > 0) return { ok: false, message: 'That course is full and has a waiting list. You can join the list on this page.' };

    const ref = newOrderRef();
    const { data: made, error } = await admin
      .from('fly_orders')
      .insert({ ref, kind: 'course', product: `course:${run.course}`, course: run.key, quantity: people.length, amount_pence: run.depositPence * people.length, buyer_name: who.buyer.name, buyer_email: who.buyer.email, buyer_phone: who.buyer.phone })
      .select('id')
      .single();
    if (error || !made) throw new Error(error?.message ?? 'no order');
    orderId = made.id as string;
    const id = orderId;

    const until = holdUntil();
    await takePlaces(
      admin,
      run,
      people.length,
      async (seat, n) => {
        const { error: e } = await admin.from('course_places').insert({
          token: newPlaceToken(),
          course: run.key,
          order_id: id,
          for_name: people[n].name,
          under18: people[n].under18,
          buyer_name: who.buyer.name,
          email: who.buyer.email,
          phone: who.buyer.phone,
          status: 'held',
          seat,
          held_until: until,
        });
        if (!e) return 'ok';
        if (e.code === '23505') return 'taken';
        throw new Error(e.message);
      },
      async () => {
        await admin.from('course_places').delete().eq('order_id', id).eq('status', 'held');
      },
    );

    const go = await toPayment(admin, { id, ref }, { name: `${run.name}: deposit`, unit: run.depositPence, quantity: people.length, email: who.buyer.email, description: run.label, back: `/courses/${run.course}/book?run=${run.start}&stopped=1` });
    return { ok: true, go };
  } catch (e) {
    if (orderId) {
      // Nothing was paid: give the places back and close the order.
      await admin.from('course_places').delete().eq('order_id', orderId).eq('status', 'held');
      await admin.from('fly_orders').update({ status: 'expired' }).eq('id', orderId).eq('status', 'pending');
    }
    if (e instanceof NoRoom) return { ok: false, message: e.message };
    logSupabaseProblem('courses, starting a booking', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: missing(e) ? CLOSED : TRY_AGAIN };
  }
}

/**
 * JOIN THE WAITING LIST of a course that is full. Nothing is paid and no
 * place is kept. Each person gets their own link, which shows where they
 * stand and lets them come off the list.
 */
export async function joinWaitingList(input: Record<string, unknown>): Promise<Started> {
  const admin = adminClient();
  if (!admin) return { ok: false, message: CLOSED };
  const raw = input && typeof input === 'object' ? input : {};
  const who = checkBuyer(raw);
  if (!who.ok) return who;
  const got = checkPeople(raw);
  if (!got.ok) return got;
  const { run, people } = got;
  try {
    const state = (await courseStates(admin)).get(run.key);
    if (state?.canBook && state.left >= people.length) return { ok: false, message: 'There are places on that course now, so you can book straight away instead of waiting.' };
    // A waiting list far longer than the course is no use to anybody, and is what a machine filling in forms would make.
    if ((state?.waiting ?? 0) + people.length > WAITING_MOST) return { ok: false, message: 'The waiting list for that course is full. Please email the office if you would still like to be considered.' };
    const { count } = await admin.from('course_places').select('id', { count: 'exact', head: true }).eq('course', run.key).eq('email', who.buyer.email).eq('status', 'waiting');
    if ((count ?? 0) + people.length > COURSE_PLACES) return { ok: false, message: 'That email address already has names on this waiting list. Open the link in the email we sent to see them.' };
    const rows = people.map((p) => ({ token: newPlaceToken(), course: run.key, for_name: p.name, under18: p.under18, buyer_name: who.buyer.name, email: who.buyer.email, phone: who.buyer.phone, status: 'waiting' }));
    const { error } = await admin.from('course_places').insert(rows);
    if (error) throw new Error(error.message);
    const mine = await placeByToken(admin, rows[0].token);
    const position = mine ? await waitingPosition(admin, mine) : 0;
    await sendWaitingEmail(
      who.buyer.email,
      who.buyer.name,
      run.key,
      rows.map((r) => ({ for_name: r.for_name, token: r.token })),
      position || 1,
    ).catch(() => false);
    return { ok: true, go: `/courses/place/${rows[0].token}?joined=${rows.length}` };
  } catch (e) {
    logSupabaseProblem('courses, joining a waiting list', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: missing(e) ? CLOSED : 'That did not go through. Please try again.' };
  }
}

/** COME OFF THE WAITING LIST, or turn down a place that was offered. Whoever has the link may. */
export async function leaveWaitingList(token: string): Promise<Started> {
  const admin = adminClient();
  if (!admin) return { ok: false, message: CLOSED };
  try {
    const p = await placeByToken(admin, token);
    if (!p || (p.status !== 'waiting' && p.status !== 'offered')) return { ok: false, message: 'That link is not for a place on a waiting list any more. Reload the page.' };
    const { data, error } = await admin
      .from('course_places')
      .update({ status: 'cancelled', seat: null, held_until: null, cancelled_at: new Date().toISOString(), note: p.status === 'offered' ? 'Turned the offered place down.' : 'Came off the waiting list.' })
      .eq('id', p.id)
      .eq('status', p.status)
      .select('id');
    if (error) throw new Error(error.message);
    if (!data?.length) return { ok: false, message: 'That has just changed somewhere else. Reload the page.' };
    return { ok: true, go: `/courses/place/${p.token}` };
  } catch (e) {
    logSupabaseProblem('courses, leaving a waiting list', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: 'That did not go through. Please try again.' };
  }
}

/**
 * TAKE UP A PLACE OFFERED FROM THE WAITING LIST: go and pay the deposit. The
 * place is already kept for this person until the offer runs out, so nothing
 * is taken here; an order is made for the one deposit and they are sent to
 * pay it. Pressing it twice carries on with the same payment.
 */
export async function payOfferedPlace(token: string): Promise<Started> {
  const admin = adminClient();
  if (!admin) return { ok: false, message: CLOSED };
  try {
    const p = await placeByToken(admin, token);
    const run = p ? runByKey(p.course) : undefined;
    if (!p || !run || p.status !== 'offered' || !p.held_until || p.held_until < new Date().toISOString() || !p.email) {
      return { ok: false, message: 'That offer is no longer open. Reload the page to see where things stand.' };
    }
    if (run.start <= todayAtClub()) return { ok: false, message: 'That course has already started.' };

    // Already part-way through paying? Carry on with that payment, not a second one.
    const earlier = await getOrder(admin, p.order_id);
    if (earlier?.status === 'paid') return { ok: true, go: `/thanks?order=${earlier.id}` };
    if (earlier?.status === 'pending') {
      if (!stripeReady()) return { ok: true, go: `/pay/${earlier.id}` };
      if (earlier.stripe_session) {
        const session = await getCheckout(earlier.stripe_session).catch(() => null);
        if (session?.status === 'open' && session.url) return { ok: true, go: session.url };
        if (session?.status === 'complete') {
          await confirmFromStripe(admin, session.id);
          return { ok: true, go: `/thanks?order=${earlier.id}` };
        }
      }
      await admin.from('fly_orders').update({ status: 'expired' }).eq('id', earlier.id).eq('status', 'pending');
    }

    const ref = newOrderRef();
    const { data: made, error } = await admin
      .from('fly_orders')
      .insert({ ref, kind: 'course', product: `course:${run.course}`, course: run.key, quantity: 1, amount_pence: run.depositPence, buyer_name: p.buyer_name ?? p.for_name, buyer_email: p.email, buyer_phone: p.phone })
      .select('id')
      .single();
    if (error || !made) throw new Error(error?.message ?? 'no order');
    const id = made.id as string;
    // Keep the place at least long enough to pay for it.
    const until = p.held_until > holdUntil() ? p.held_until : holdUntil();
    const { data: tied, error: e2 } = await admin.from('course_places').update({ order_id: id, held_until: until }).eq('id', p.id).eq('status', 'offered').select('id');
    if (e2 || !tied?.length) {
      await admin.from('fly_orders').update({ status: 'expired' }).eq('id', id);
      return { ok: false, message: 'That offer has just changed. Reload the page.' };
    }
    const go = await toPayment(admin, { id, ref }, { name: `${run.name}: deposit`, unit: run.depositPence, quantity: 1, email: p.email, description: run.label, back: `/courses/place/${p.token}?stopped=1` });
    return { ok: true, go };
  } catch (e) {
    logSupabaseProblem('courses, paying for an offered place', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: TRY_AGAIN };
  }
}
