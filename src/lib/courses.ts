import type { SupabaseClient } from '@supabase/supabase-js';
import { OFFER_DAYS, courseRuns, type CourseRun } from '@/content/courses';
import { HOLD_MINUTES } from '@/content/fly';
import { NoRoom, randomToken, todayAtClub, type Order } from '@/lib/fly';

/**
 * PLACES ON COURSES — the engine behind booking a course online.
 *
 * Server only. It uses the server's own Supabase client; the table
 * (course_places, in supabase/setup.sql) cannot be reached from a browser.
 *
 * THE IDEA. A course on its dates (a "run") has a fixed number of places.
 * One row is one person's place, or their place on the waiting list:
 *
 *   held       kept while somebody pays the deposit
 *   booked     deposit paid, or entered by the office: the place is theirs
 *   waiting    on the waiting list. No seat, nothing paid
 *   offered    a place came free and is kept for this person, from the
 *              waiting list, for a few days, for them to pay the deposit
 *   cancelled  given up, or a hold or an offer that ran out
 *
 * A COURSE CANNOT BE OVERSOLD. Every place taken has a numbered seat and the
 * database refuses two people in one seat. `takePlaces` tries the free
 * numbers in turn; if somebody else took one in the same instant the
 * database says so and the next is tried. Do not replace that with a count.
 *
 * THE WAITING LIST COMES FIRST. While anybody is waiting for a course, a
 * place that comes free is not put back on public sale: staff offer it to
 * the next person on the list (the office page), who gets a link to pay.
 *
 * Nothing here writes a name, an address or a number to a log.
 */

export type PlaceStatus = 'held' | 'booked' | 'waiting' | 'offered' | 'cancelled';
export type Place = {
  id: string;
  token: string;
  course: string;
  order_id: string | null;
  for_name: string;
  under18: boolean;
  buyer_name: string | null;
  email: string | null;
  phone: string | null;
  status: PlaceStatus;
  seat: number | null;
  held_until: string | null;
  demo: boolean;
  note: string | null;
  created_at: string;
  booked_at: string | null;
  cancelled_at: string | null;
};

/** The statuses that occupy a seat. */
export const SEATED: PlaceStatus[] = ['held', 'booked', 'offered'];
/** A hold lasts a little longer than Stripe's payment page can, so money never arrives for a place already let go. */
const HOLD_MS = (HOLD_MINUTES + 5) * 60_000;
export const holdUntil = () => new Date(Date.now() + HOLD_MS).toISOString();
export const offerUntil = () => new Date(Date.now() + OFFER_DAYS * 86_400_000).toISOString();
export const isToken = (x: unknown): x is string => typeof x === 'string' && /^[A-Za-z0-9_-]{16,60}$/.test(x);
export const newPlaceToken = () => randomToken();
export const NOT_PAID_IN_TIME = 'Not paid for in time.';

/**
 * Let go of places whose time has run out: a hold nobody paid for, and an
 * offer from the waiting list that was not taken up. Then clear away rows
 * that never became a booking and are finished with, so the site does not go
 * on holding names for no reason. Cheap, and safe to call often.
 */
export async function releaseCoursePlaces(admin: SupabaseClient) {
  const now = new Date().toISOString();
  await admin.from('course_places').update({ status: 'cancelled', seat: null, held_until: null, note: NOT_PAID_IN_TIME, cancelled_at: now }).eq('status', 'held').lt('held_until', now);
  await admin.from('course_places').update({ status: 'cancelled', seat: null, held_until: null, note: 'The offer of a place was not taken up in time.', cancelled_at: now }).eq('status', 'offered').lt('held_until', now);
  await admin
    .from('course_places')
    .delete()
    .eq('status', 'cancelled')
    .is('booked_at', null)
    .lt('cancelled_at', new Date(Date.now() - 2 * 86_400_000).toISOString());
}

/** How one course stands. Numbers only: nothing about who. */
export type RunState = {
  key: string;
  /** places not taken */
  left: number;
  waiting: number;
  /** can a place be bought now? Not if it is full, has started, or somebody is waiting */
  canBook: boolean;
  /** has the course started (or finished)? */
  started: boolean;
};

export async function courseStates(admin: SupabaseClient): Promise<Map<string, RunState>> {
  await releaseCoursePlaces(admin);
  const { data, error } = await admin
    .from('course_places')
    .select('course, status')
    .in('status', [...SEATED, 'waiting'])
    .limit(5000);
  if (error) throw new Error(error.message);
  const today = todayAtClub();
  const out = new Map<string, RunState>();
  for (const r of courseRuns()) {
    const mine = (data ?? []).filter((p) => p.course === r.key);
    const taken = mine.filter((p) => p.status !== 'waiting').length;
    const waiting = mine.length - taken;
    const left = Math.max(0, r.places - taken);
    const started = r.start <= today;
    out.set(r.key, { key: r.key, left, waiting, started, canBook: !started && left > 0 && waiting === 0 });
  }
  return out;
}

/**
 * Put people into places on one course — all of them or none.
 *
 * `place(seat, n)` is handed a free seat number and must write it. It answers
 * 'ok' or 'taken' (the database refused: somebody else got that seat first),
 * or throws. If the course fills part-way, `undo` gives back the seats this
 * call took and NoRoom is thrown.
 */
export async function takePlaces(admin: SupabaseClient, run: CourseRun, count: number, place: (seat: number, n: number) => Promise<'ok' | 'taken'>, undo: () => Promise<void>) {
  await releaseCoursePlaces(admin);
  const { data, error } = await admin.from('course_places').select('seat').eq('course', run.key).in('status', SEATED).limit(200);
  if (error) throw new Error(error.message);
  const used = new Set((data ?? []).map((r) => r.seat as number));
  const full = count === 1 ? 'The last place on that course has just gone. You can join the waiting list.' : `There are not ${count} places left on that course. Choose fewer, or join the waiting list.`;
  if (run.places - used.size < count) throw new NoRoom(full);
  let placed = 0;
  try {
    for (let seat = 1; seat <= run.places && placed < count; seat++) {
      if (used.has(seat)) continue;
      if ((await place(seat, placed)) === 'ok') placed++;
    }
    if (placed < count) throw new NoRoom(full);
  } catch (e) {
    if (placed > 0) await undo();
    throw e;
  }
}

export async function placeByToken(admin: SupabaseClient, token: unknown): Promise<Place | null> {
  if (!isToken(token)) return null;
  const { data, error } = await admin.from('course_places').select('*').eq('token', token).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Place | null) ?? null;
}

export async function placesOf(admin: SupabaseClient, orderId: string): Promise<Place[]> {
  const { data, error } = await admin.from('course_places').select('*').eq('order_id', orderId).order('seat', { ascending: true }).order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Place[];
}

/** Where somebody stands on a course's waiting list: 1 is next. 0 if they are not on it. */
export async function waitingPosition(admin: SupabaseClient, p: Place): Promise<number> {
  if (p.status !== 'waiting') return 0;
  const { data, error } = await admin.from('course_places').select('id').eq('course', p.course).eq('status', 'waiting').order('created_at', { ascending: true }).order('id', { ascending: true }).limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []).findIndex((r) => r.id === p.id) + 1;
}

/**
 * A COURSE ORDER HAS BEEN PAID FOR — the places kept for it become bookings.
 * Called once, by whichever of Stripe's two routes arrives first
 * (`fulfilOrder` in src/lib/fly.ts makes sure of that).
 *
 * If a place's hold somehow ran out before the money arrived, the buyer is
 * not left empty-handed: the place is taken again if there is still room,
 * and if there is not, the person goes to the front of the office's
 * attention with a note saying a deposit was paid, to be found a place or
 * refunded.
 */
export async function bookCoursePlaces(admin: SupabaseClient, order: Order) {
  const now = new Date().toISOString();
  const { error } = await admin.from('course_places').update({ status: 'booked', held_until: null, booked_at: now, demo: order.demo, note: null }).eq('order_id', order.id).in('status', ['held', 'offered']);
  if (error) throw new Error(error.message);
  const { data: lost, error: e2 } = await admin.from('course_places').select('id, course').eq('order_id', order.id).eq('status', 'cancelled').is('booked_at', null);
  if (e2) throw new Error(e2.message);
  for (const row of lost ?? []) {
    const run = courseRuns().find((r) => r.key === row.course);
    let seated = false;
    if (run) {
      try {
        await takePlaces(
          admin,
          run,
          1,
          async (seat) => {
            const { error: e } = await admin.from('course_places').update({ status: 'booked', seat, held_until: null, booked_at: now, cancelled_at: null, demo: order.demo, note: null }).eq('id', row.id as string);
            if (!e) return 'ok';
            if (e.code === '23505') return 'taken';
            throw new Error(e.message);
          },
          async () => {},
        );
        seated = true;
      } catch (e) {
        if (!(e instanceof NoRoom)) throw e;
      }
    }
    if (!seated) {
      await admin
        .from('course_places')
        .update({ status: 'waiting', seat: null, cancelled_at: null, demo: order.demo, note: `DEPOSIT PAID (${order.ref}) but the course filled first: offer the next free place, or refund.` })
        .eq('id', row.id as string);
    }
  }
}
