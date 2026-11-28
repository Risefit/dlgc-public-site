import { randomBytes, randomInt } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CHANGE_UNTIL_DAYS, HOLD_MINUTES, SEASON, SESSIONS, VOUCHER_MONTHS, productById, type SessionId } from '@/content/fly';

/**
 * THE BOOKING ENGINE — sessions, seats, orders and vouchers.
 *
 * Server only. Everything here uses the server's own Supabase client (the
 * secret key); the tables cannot be reached from a browser at all (migration
 * 013). The public pages call this through the actions in src/app/(site), which
 * check what a visitor sends before any of it gets here.
 *
 * THE IDEA. A voucher is one flight somebody is owed. It starts "unused",
 * becomes "booked" when it is given a seat in a session, and "flown"
 * afterwards. Buying a flight on a date is buying a voucher and booking it in
 * the same breath; a gift is a voucher handed to somebody else to book later.
 * The voucher's code is the key to it — whoever has the code can choose or
 * change the date — so codes are long, random, and never guessable.
 *
 * SEATS CANNOT BE DOUBLE-BOOKED. A voucher takes a numbered seat, and the
 * database refuses two vouchers in one seat. `takeSeats` simply tries the
 * free numbers in turn; if somebody else took one in the same instant the
 * database says so and the next number is tried. No locks, no races.
 *
 * WHILE SOMEBODY PAYS their seats are "held" for HOLD_MINUTES. A hold that
 * runs out is released the next time anybody looks at that session.
 *
 * Nothing here writes a customer's name, address or number to a log.
 */

export type Slot = { id: number; day: string; session: SessionId; capacity: number; status: 'open' | 'closed' | 'weather'; note: string | null };
export type Voucher = {
  code: string;
  order_id: string | null;
  product: string;
  for_name: string | null;
  email: string | null;
  phone: string | null;
  status: 'held' | 'unused' | 'booked' | 'flown' | 'void';
  slot_id: number | null;
  seat: number | null;
  held_until: string | null;
  valid_until: string;
  changes: number;
  rebook: boolean;
  demo: boolean;
  note: string | null;
  created_at: string;
};
export type Order = {
  id: string;
  ref: string;
  kind: 'dated' | 'gift' | 'course';
  product: string;
  quantity: number;
  amount_pence: number;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string | null;
  gift_message: string | null;
  /** for a course order: which course on which dates ("five-day:2027-07-05") */
  course: string | null;
  status: 'pending' | 'paid' | 'expired' | 'refunded';
  demo: boolean;
  stripe_session: string | null;
  emailed: boolean;
  created_at: string;
  paid_at: string | null;
};

/** Today's date at the club (Europe/London), as YYYY-MM-DD. */
export function todayAtClub(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T12:00:00Z`));
/** "Saturday 4 April 2027" */
export const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** What a session is called, with when it starts: "Morning, from 8:30am". */
export const sessionLabel = (s: string) => {
  const known = SESSIONS[s as SessionId];
  return known ? `${known.label}, from ${known.from}` : s;
};

/**
 * THE DAYS OF THE SEASON between two dates (both included), from the club's
 * standing pattern in src/content/fly.ts: the months it flies visitors and
 * the days of the week.
 */
export function seasonDays(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) {
    const month = Number(d.slice(5, 7));
    if (month < SEASON.firstMonth || month > SEASON.lastMonth) continue;
    if (!SEASON.weekdays.includes(new Date(`${d}T12:00:00Z`).getUTCDay())) continue;
    out.push(d);
  }
  return out;
}

/** The season to offer now: this year's until it is over, then next year's. First and last day. */
export function seasonNow(today = todayAtClub()): { first: string; last: string } {
  const pad = (n: number) => String(n).padStart(2, '0');
  const lastDayOf = (y: number) => `${y}-${pad(SEASON.lastMonth)}-${pad(new Date(Date.UTC(y, SEASON.lastMonth, 0)).getUTCDate())}`;
  let year = Number(today.slice(0, 4));
  if (today > lastDayOf(year)) year += 1;
  return { first: `${year}-${pad(SEASON.firstMonth)}-01`, last: lastDayOf(year) };
}

let seasonMade = '';
/**
 * OPEN THE SEASON'S SESSIONS, if they are not there already. Every day of
 * the season gets its morning and afternoon session with the standing number
 * of places. It only ever ADDS what is missing: a session that exists is left
 * exactly as it is, so one that staff have closed, cancelled or resized stays
 * that way. Done once a day at most for each running copy of the site; it
 * costs one request and is safe to repeat.
 */
export async function ensureSeason(admin: SupabaseClient) {
  const today = todayAtClub();
  const { first, last } = seasonNow(today);
  const key = `${today}|${first}|${SEASON.places}`;
  if (seasonMade === key) return;
  const from = first > today ? first : addDays(today, 1);
  const rows = seasonDays(from, last).flatMap((day) => SEASON.sessions.map((session) => ({ day, session, capacity: SEASON.places })));
  if (rows.length > 0) {
    const { error } = await admin.from('fly_slots').upsert(rows, { onConflict: 'day,session', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }
  seasonMade = key;
}

// Letters and digits that cannot be mistaken for one another when read out.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const pick = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
/** A voucher code: FLY-XXXXX-XXXXX-XXXXX. Fifteen characters from 31, about 74 bits. */
export const newVoucherCode = () => `FLY-${pick(5)}-${pick(5)}-${pick(5)}`;
/** A short reference to quote on the telephone. Not a secret. */
export const newOrderRef = () => `DL-${pick(6)}`;
export const isVoucherCode = (x: unknown): x is string => typeof x === 'string' && /^FLY-[A-Z2-9]{5}-[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(x);
/** Tidy a code as somebody typed it: any case, spaces, missing hyphens. */
export function tidyCode(x: unknown): string {
  if (typeof x !== 'string') return '';
  const raw = x.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = raw.startsWith('FLY') ? raw.slice(3) : raw;
  return body.length === 15 ? `FLY-${body.slice(0, 5)}-${body.slice(5, 10)}-${body.slice(10)}` : '';
}
export const isUuid = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
export const randomToken = () => randomBytes(18).toString('base64url');

const TAKEN = ['held', 'booked', 'flown'];

/** Let go of seats whose time to pay has run out. Cheap, and safe to call often. */
export async function releaseExpiredHolds(admin: SupabaseClient) {
  await admin
    .from('fly_vouchers')
    .update({ status: 'void', slot_id: null, seat: null })
    .eq('status', 'held')
    .lt('held_until', new Date().toISOString());
}

export type Availability = { id: number; day: string; session: SessionId; left: number };

/**
 * Every open session from tomorrow on, with the places left in each. Sessions
 * that are full are left in (with 0) so the calendar can say "full" rather
 * than look as if the day does not exist.
 */
export async function availability(admin: SupabaseClient, until?: string): Promise<Availability[]> {
  await ensureSeason(admin);
  await releaseExpiredHolds(admin);
  const from = addDays(todayAtClub(), 1);
  let q = admin.from('fly_slots').select('id, day, session, capacity').eq('status', 'open').gte('day', from).order('day', { ascending: true }).limit(1000);
  if (until) q = q.lte('day', until);
  const { data: slots, error } = await q;
  if (error) throw new Error(error.message);
  if (!slots || slots.length === 0) return [];
  const { data: taken, error: e2 } = await admin
    .from('fly_vouchers')
    .select('slot_id')
    .in('slot_id', slots.map((s) => s.id))
    .in('status', TAKEN)
    .limit(10000);
  if (e2) throw new Error(e2.message);
  const used = new Map<number, number>();
  for (const t of taken ?? []) used.set(t.slot_id as number, (used.get(t.slot_id as number) ?? 0) + 1);
  return slots
    .map((s) => ({ id: s.id as number, day: s.day as string, session: s.session as SessionId, left: Math.max(0, (s.capacity as number) - (used.get(s.id as number) ?? 0)) }))
    .sort((a, b) => (a.day === b.day ? (a.session === 'morning' ? -1 : 1) : a.day < b.day ? -1 : 1));
}

export class NoRoom extends Error {}

/** A session that can still be booked: open, in the future, known. */
export async function bookableSlot(admin: SupabaseClient, slotId: unknown): Promise<Slot> {
  const id = Number(slotId);
  if (!Number.isInteger(id) || id <= 0) throw new NoRoom('That session could not be found.');
  const { data, error } = await admin.from('fly_slots').select('id, day, session, capacity, status, note').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  const slot = data as Slot | null;
  if (!slot || slot.status !== 'open' || slot.day <= todayAtClub()) throw new NoRoom('That session is no longer open for booking. Please choose another.');
  return slot;
}

/**
 * Put vouchers into seats in one session — all of them or none.
 *
 * `place(seat)` is handed a free seat number and must write it (an insert of a
 * new held voucher, or an update of an unused one). It answers 'ok', 'taken'
 * (the database refused: somebody else got that seat first) or throws. If the
 * session runs out part-way, the seats already taken by this call are given
 * back through `undo` and NoRoom is thrown.
 */
export async function takeSeats(
  admin: SupabaseClient,
  slot: Slot,
  count: number,
  place: (seat: number, n: number) => Promise<'ok' | 'taken'>,
  undo: () => Promise<void>,
) {
  await releaseExpiredHolds(admin);
  const { data, error } = await admin.from('fly_vouchers').select('seat').eq('slot_id', slot.id).in('status', TAKEN).limit(200);
  if (error) throw new Error(error.message);
  const used = new Set((data ?? []).map((r) => r.seat as number));
  if (slot.capacity - used.size < count) throw new NoRoom(count === 1 ? 'That session has just filled up. Please choose another.' : `There are not ${count} places left in that session. Please choose another, or fewer people.`);
  let placed = 0;
  try {
    for (let seat = 1; seat <= slot.capacity && placed < count; seat++) {
      if (used.has(seat)) continue;
      if ((await place(seat, placed)) === 'ok') placed++;
    }
    if (placed < count) throw new NoRoom('That session has just filled up. Please choose another.');
  } catch (e) {
    if (placed > 0) await undo();
    throw e;
  }
}

/** Twelve months from today, as a date. */
export const validUntil = () => {
  const d = new Date(`${todayAtClub()}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + VOUCHER_MONTHS);
  return d.toISOString().slice(0, 10);
};

export async function getOrder(admin: SupabaseClient, id: unknown): Promise<Order | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await admin.from('fly_orders').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Order | null) ?? null;
}
export async function vouchersOf(admin: SupabaseClient, orderId: string): Promise<Voucher[]> {
  const { data, error } = await admin.from('fly_vouchers').select('*').eq('order_id', orderId).order('created_at', { ascending: true }).order('seat', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Voucher[];
}
export async function getVoucher(admin: SupabaseClient, code: unknown): Promise<Voucher | null> {
  if (!isVoucherCode(code)) return null;
  const { data, error } = await admin.from('fly_vouchers').select('*').eq('code', code).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Voucher | null) ?? null;
}
export async function getSlot(admin: SupabaseClient, id: number | null): Promise<Slot | null> {
  if (!id) return null;
  const { data } = await admin.from('fly_slots').select('id, day, session, capacity, status, note').eq('id', id).maybeSingle();
  return (data as Slot | null) ?? null;
}

/**
 * AN ORDER HAS BEEN PAID FOR — make it real. Safe to call twice: Stripe tells
 * us about a payment by two routes (its message to the server, and the
 * customer coming back to the site), and whichever arrives second finds the
 * work done and changes nothing.
 *
 * A dated order's held seats become bookings. A gift order's vouchers are
 * made now. A course order's places become bookings (the `course` job). If a dated order's hold somehow ran out before the money arrived,
 * the customer is not left empty-handed: they get vouchers to book with.
 */
export async function fulfilOrder(
  admin: SupabaseClient,
  orderId: string,
  how: { demo?: boolean; stripeSession?: string },
  /** what to do for a course order: its places become bookings (src/lib/courses.ts) */
  course?: (order: Order) => Promise<void>,
): Promise<Order | null> {
  // Only the first caller gets a row back from this update.
  const { data: won, error } = await admin
    .from('fly_orders')
    .update({ status: 'paid', paid_at: new Date().toISOString(), demo: how.demo === true, ...(how.stripeSession ? { stripe_session: how.stripeSession } : {}) })
    .eq('id', orderId)
    .eq('status', 'pending')
    .select('*');
  if (error) throw new Error(error.message);
  const order = (won?.[0] as Order | undefined) ?? null;
  if (!order) return getOrder(admin, orderId);

  // A course order has places, not vouchers.
  if (order.kind === 'course') {
    if (course) await course(order);
    return order;
  }

  const now = new Date().toISOString();
  let made = 0;
  if (order.kind === 'dated') {
    const { data: booked, error: e2 } = await admin
      .from('fly_vouchers')
      .update({ status: 'booked', held_until: null, booked_at: now, demo: order.demo })
      .eq('order_id', order.id)
      .eq('status', 'held')
      .select('code');
    if (e2) throw new Error(e2.message);
    made = booked?.length ?? 0;
  }
  // A gift — or seats that could not be kept: vouchers with no date yet.
  const short = order.quantity - made;
  if (short > 0) {
    const rows = Array.from({ length: short }, () => ({
      code: newVoucherCode(),
      order_id: order.id,
      product: order.product,
      email: order.buyer_email,
      phone: order.buyer_phone,
      status: 'unused',
      valid_until: validUntil(),
      demo: order.demo,
      rebook: order.kind === 'dated',
    }));
    const { error: e3 } = await admin.from('fly_vouchers').insert(rows);
    if (e3) throw new Error(e3.message);
  }
  return order;
}

/** Can this voucher's date still be changed online? */
export function canChange(v: Voucher, slot: Slot | null): boolean {
  if (v.status === 'unused') return true;
  if (v.status !== 'booked' || !slot) return false;
  return slot.day >= addDays(todayAtClub(), CHANGE_UNTIL_DAYS);
}

/** What a product costs for a number of people — from the content file, never from the browser. */
export function priceFor(productId: unknown, quantity: unknown): { ok: true; product: NonNullable<ReturnType<typeof productById>>; quantity: number; amount: number } | { ok: false; message: string } {
  const product = typeof productId === 'string' ? productById(productId) : undefined;
  const q = Number(quantity);
  if (!product) return { ok: false, message: 'That is not something the club sells. Reload the page.' };
  if (!Number.isInteger(q) || q < 1 || q > product.max) return { ok: false, message: `You can buy up to ${product.max} at once here. For a bigger group, ring the office.` };
  return { ok: true, product, quantity: q, amount: product.pricePence * q };
}

export { HOLD_MINUTES };
