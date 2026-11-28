'use server';

import { redirect } from 'next/navigation';
import { isStaff, requireStaff, refusal } from '@/lib/staff';
import { createClient } from '@/lib/supabase/server';
import { logSupabaseProblem } from '@/lib/supabase/admin';
import { addDays, ensureSeason, isDay, isVoucherCode, newVoucherCode, releaseExpiredHolds, tidyCode, todayAtClub, validUntil, type Voucher } from '@/lib/fly';
import { PRODUCTS, SEASON, SESSIONS } from '@/content/fly';
import { sendCancelledEmail } from '@/lib/fly-orders';
import { mailReady } from '@/lib/mail';
import { stripeReady, stripeTestKey } from '@/lib/stripe';

/**
 * THE FLIGHTS PAGE — what club staff do about the public's bookings:
 * open and close flying sessions, see who is coming, mark who has flown,
 * cancel a session for the weather, and issue a voucher by hand (for a sale
 * taken over the telephone, or to honour a voucher from the old system).
 *
 * Every action here begins with requireStaff(), except signIn and signOut
 * at the foot, which are the way in and out. The names, email addresses
 * and telephone numbers here are customers' — members of the public — and are
 * shown only on this page. None of it is written to a log.
 */

export type Flyer = { code: string; name: string; email: string | null; phone: string | null; status: Voucher['status']; demo: boolean; orderRef: string | null; changes: number };
export type Session = { id: number; day: string; session: 'morning' | 'afternoon'; capacity: number; status: 'open' | 'closed' | 'weather'; flyers: Flyer[]; held: number };
export type FlightsData = {
  ready: boolean;
  today: string;
  sessions: Session[];
  /** bought, no date chosen yet */
  waiting: number;
  /** paid orders in the last 30 days, test ones left out */
  recent: { orders: number; pence: number };
  tests: number;
  payments: 'none' | 'test' | 'live';
  mail: boolean;
  /** the standing season, in a sentence, for the page to explain what opens by itself */
  season: string;
};
export type Outcome = { ok: true; message: string; codes?: string[]; ring?: { name: string; phone: string | null; email: string | null }[] } | { ok: false; message: string };

const refuse = (e: unknown): Outcome => ({ ok: false, message: refusal(e, 'The Flights page') });
const line = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

export async function loadFlights(): Promise<FlightsData | { ok: false; message: string }> {
  let ctx;
  try {
    ctx = await requireStaff();
  } catch (e) {
    return { ok: false, message: refusal(e, 'The Flights page') };
  }
  const { admin } = ctx;
  const today = todayAtClub();
  const payments = !stripeReady() ? 'none' : stripeTestKey() ? 'test' : 'live';
  const month = (m: number) => new Date(Date.UTC(2001, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  const season = `${SEASON.weekdays.length === 7 ? 'Every day' : 'On its flying days'} from ${month(SEASON.firstMonth)} to ${month(SEASON.lastMonth)} the site opens ${SEASON.sessions.map((s) => `${/^[aeiou]/i.test(SESSIONS[s].label) ? 'an' : 'a'} ${SESSIONS[s].label.toLowerCase()} session from ${SESSIONS[s].from}`).join(' and ')}, with ${SEASON.places} places in each, by itself.`;
  const empty: FlightsData = { ready: false, today, sessions: [], waiting: 0, recent: { orders: 0, pence: 0 }, tests: 0, payments, mail: mailReady(), season };
  try {
    // The season's sessions open by themselves; make sure they are there to see.
    await ensureSeason(admin).catch(() => undefined);
    await releaseExpiredHolds(admin);
    const { data: slots, error } = await admin.from('fly_slots').select('id, day, session, capacity, status').gte('day', addDays(today, -1)).order('day', { ascending: true }).limit(1200);
    if (error) return empty;
    const ids = (slots ?? []).map((s) => s.id as number);
    const { data: vs } = ids.length
      ? await admin.from('fly_vouchers').select('code, for_name, email, phone, status, demo, slot_id, seat, order_id, changes').in('slot_id', ids).in('status', ['held', 'booked', 'flown']).order('seat', { ascending: true }).limit(8000)
      : { data: [] as never[] };
    const orderIds = [...new Set((vs ?? []).map((v) => v.order_id as string | null).filter(Boolean))] as string[];
    const { data: orders } = orderIds.length ? await admin.from('fly_orders').select('id, ref').in('id', orderIds) : { data: [] as never[] };
    const refOf = new Map((orders ?? []).map((o) => [o.id as string, o.ref as string]));
    const sessions: Session[] = (slots ?? []).map((s) => {
      const mine = (vs ?? []).filter((v) => v.slot_id === s.id);
      return {
        id: s.id as number,
        day: s.day as string,
        session: s.session as Session['session'],
        capacity: s.capacity as number,
        status: s.status as Session['status'],
        held: mine.filter((v) => v.status === 'held').length,
        flyers: mine
          .filter((v) => v.status !== 'held')
          .map((v) => ({ code: v.code as string, name: (v.for_name as string | null) ?? '', email: v.email as string | null, phone: v.phone as string | null, status: v.status as Voucher['status'], demo: v.demo === true, orderRef: v.order_id ? (refOf.get(v.order_id as string) ?? null) : null, changes: (v.changes as number) ?? 0 })),
      };
    });
    const { count: waiting } = await admin.from('fly_vouchers').select('code', { count: 'exact', head: true }).eq('status', 'unused').eq('demo', false);
    const { count: tests } = await admin.from('fly_vouchers').select('code', { count: 'exact', head: true }).eq('demo', true).in('status', ['unused', 'booked', 'flown']);
    const { data: paid } = await admin.from('fly_orders').select('amount_pence').eq('status', 'paid').eq('demo', false).gte('paid_at', new Date(Date.now() - 30 * 86_400_000).toISOString()).limit(5000);
    return { ...empty, ready: true, sessions, waiting: waiting ?? 0, tests: tests ?? 0, recent: { orders: paid?.length ?? 0, pence: (paid ?? []).reduce((n, o) => n + (o.amount_pence as number), 0) } };
  } catch (e) {
    logSupabaseProblem('flights page, loading', { message: e instanceof Error ? e.message : undefined });
    return empty;
  }
}

/** Open sessions on every chosen weekday between two dates. Sessions that already exist are left alone. */
export async function addSessions(input: { from: string; to: string; weekdays: number[]; sessions: string[]; capacity: number }): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    const { from, to } = input ?? ({} as typeof input);
    const capacity = Number(input?.capacity);
    const weekdays = (Array.isArray(input?.weekdays) ? input.weekdays : []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
    const sessions = (Array.isArray(input?.sessions) ? input.sessions : []).filter((s) => s === 'morning' || s === 'afternoon');
    if (!isDay(from) || !isDay(to) || to < from) return { ok: false, message: 'Please give a first and a last date, in that order.' };
    if (from < todayAtClub()) return { ok: false, message: 'The first date is in the past.' };
    if (addDays(from, 366) < to) return { ok: false, message: 'Please open no more than a year at a time.' };
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 40) return { ok: false, message: 'Places must be a number from 1 to 40.' };
    if (weekdays.length === 0 || sessions.length === 0) return { ok: false, message: 'Tick at least one day of the week and one session.' };
    const rows: { day: string; session: string; capacity: number; created_by: string }[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      if (!weekdays.includes(new Date(`${d}T12:00:00Z`).getUTCDay())) continue;
      for (const s of sessions) rows.push({ day: d, session: s, capacity, created_by: me.id });
    }
    if (rows.length === 0) return { ok: false, message: 'There are none of those days between the two dates.' };
    const { data, error } = await admin.from('fly_slots').upsert(rows, { onConflict: 'day,session', ignoreDuplicates: true }).select('id');
    if (error) throw new Error(error.message);
    const made = data?.length ?? 0;
    return { ok: true, message: `${made} ${made === 1 ? 'session' : 'sessions'} opened${rows.length - made > 0 ? `; ${rows.length - made} were already there and were left as they are` : ''}.` };
  } catch (e) {
    if (e instanceof Error && /not-(allowed|configured)/.test(e.message)) return refuse(e);
    logSupabaseProblem('flights page, opening sessions', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: 'The sessions could not be opened. If flight sales have never worked, run supabase/setup.sql.' };
  }
}

/** Close a session to new bookings, open it again, or change how many can fly. People already booked stay booked. */
export async function setSession(id: number, change: { status?: 'open' | 'closed'; capacity?: number }): Promise<Outcome> {
  try {
    const { admin } = await requireStaff();
    if (!Number.isInteger(id)) return { ok: false, message: 'That session could not be found.' };
    const patch: Record<string, unknown> = {};
    if (change?.status === 'open' || change?.status === 'closed') patch.status = change.status;
    if (change?.capacity !== undefined) {
      const c = Number(change.capacity);
      if (!Number.isInteger(c) || c < 0 || c > 40) return { ok: false, message: 'Places must be a number from 0 to 40.' };
      const { data: top } = await admin.from('fly_vouchers').select('seat').eq('slot_id', id).in('status', ['held', 'booked', 'flown']).order('seat', { ascending: false }).limit(1);
      const highest = (top?.[0]?.seat as number | undefined) ?? 0;
      if (c < highest) return { ok: false, message: `There are already people booked up to place ${highest}. Close the session to stop more bookings instead.` };
      patch.capacity = c;
    }
    if (Object.keys(patch).length === 0) return { ok: false, message: 'Nothing to change.' };
    const { data, error } = await admin.from('fly_slots').update(patch).eq('id', id).neq('status', 'weather').select('id');
    if (error) throw new Error(error.message);
    if (!data?.length) return { ok: false, message: 'That session was cancelled for weather and cannot be reopened. Open a new one.' };
    return { ok: true, message: patch.status === 'closed' ? 'Closed to new bookings. Anybody already booked is still booked.' : patch.status === 'open' ? 'Open for booking again.' : 'Places changed.' };
  } catch (e) {
    return refuse(e);
  }
}

/**
 * CANCEL A SESSION — for weather, or any reason the club cannot fly. Everybody
 * booked gets their flight back as a voucher to book again, free, and is
 * emailed the link if email is set up. The answer lists everybody affected
 * with their numbers, so somebody can ring those the email will not reach in
 * time. The session cannot be booked again afterwards.
 */
export async function cancelSession(id: number): Promise<Outcome> {
  try {
    const { admin } = await requireStaff();
    if (!Number.isInteger(id)) return { ok: false, message: 'That session could not be found.' };
    const { data: slot } = await admin.from('fly_slots').select('id, day, session, status').eq('id', id).maybeSingle();
    if (!slot) return { ok: false, message: 'That session could not be found.' };
    const { error } = await admin.from('fly_slots').update({ status: 'weather' }).eq('id', id);
    if (error) throw new Error(error.message);
    await admin.from('fly_vouchers').update({ status: 'void', slot_id: null, seat: null }).eq('slot_id', id).eq('status', 'held');
    const { data: moved, error: e2 } = await admin.from('fly_vouchers').update({ status: 'unused', slot_id: null, seat: null, rebook: true }).eq('slot_id', id).eq('status', 'booked').select('code, for_name, email, phone');
    if (e2) throw new Error(e2.message);
    let emailed = 0;
    for (const v of moved ?? []) {
      if (await sendCancelledEmail({ code: v.code as string, email: v.email as string | null, for_name: v.for_name as string | null }, slot.day as string, slot.session as string)) emailed++;
    }
    const n = moved?.length ?? 0;
    return {
      ok: true,
      message:
        n === 0
          ? 'Session cancelled. Nobody was booked on it.'
          : `Session cancelled. ${n} ${n === 1 ? 'person has' : 'people have'} their flight back to book again${emailed > 0 ? `, and ${emailed === n ? 'all have' : `${emailed} have`} been emailed the link` : ''}.${emailed < n ? ' Please ring the people below.' : ''}`,
      ring: (moved ?? []).map((v) => ({ name: (v.for_name as string | null) ?? 'No name', phone: v.phone as string | null, email: v.email as string | null })),
    };
  } catch (e) {
    if (e instanceof Error && /not-(allowed|configured)/.test(e.message)) return refuse(e);
    logSupabaseProblem('flights page, cancelling a session', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: 'The session could not be cancelled. Try again.' };
  }
}

/** Mark somebody as having flown, or put that right. */
export async function setFlown(codeIn: string, flown: boolean): Promise<Outcome> {
  try {
    const { admin } = await requireStaff();
    const code = tidyCode(codeIn);
    if (!isVoucherCode(code)) return { ok: false, message: 'That booking could not be found.' };
    const { data, error } = await admin.from('fly_vouchers').update({ status: flown ? 'flown' : 'booked' }).eq('code', code).eq('status', flown ? 'booked' : 'flown').select('code');
    if (error) throw new Error(error.message);
    if (!data?.length) return { ok: false, message: 'That booking has changed. Reload the page.' };
    return { ok: true, message: flown ? 'Marked as flown.' : 'Marked as not flown yet.' };
  } catch (e) {
    return refuse(e);
  }
}

/**
 * Make vouchers by hand — for a sale the office took over the telephone, or
 * to give somebody with a voucher from the old system a code that works here.
 * No money is involved; the note says why it was issued.
 */
export async function issueVouchers(input: { name: string; note: string; quantity: number }): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    const quantity = Number(input?.quantity);
    const name = line(input?.name, 120);
    const note = line(input?.note, 300);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return { ok: false, message: 'Issue between 1 and 10 at a time.' };
    if (note.length < 3) return { ok: false, message: 'Please say why it is being issued: who paid, or the old voucher’s number.' };
    const rows = Array.from({ length: quantity }, () => ({ code: newVoucherCode(), product: PRODUCTS[0].id, for_name: name || null, status: 'unused', valid_until: validUntil(), note, issued_by: me.id }));
    const { error } = await admin.from('fly_vouchers').insert(rows);
    if (error) throw new Error(error.message);
    return { ok: true, message: `${quantity} ${quantity === 1 ? 'voucher' : 'vouchers'} issued, valid for twelve months. Give the code to the customer; it is how they choose a date.`, codes: rows.map((r) => r.code) };
  } catch (e) {
    if (e instanceof Error && /not-(allowed|configured)/.test(e.message)) return refuse(e);
    logSupabaseProblem('flights page, issuing vouchers', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: 'The vouchers could not be issued. If flight sales have never worked, run supabase/setup.sql.' };
  }
}

/** Clear away everything bought on the test payment page: the vouchers are voided and their seats freed. */
export async function voidTests(): Promise<Outcome> {
  try {
    const { admin } = await requireStaff();
    const { data, error } = await admin.from('fly_vouchers').update({ status: 'void', slot_id: null, seat: null }).eq('demo', true).in('status', ['unused', 'booked', 'flown', 'held']).select('code');
    if (error) throw new Error(error.message);
    // Test course places too: the seats are freed. (If the courses' table is not there yet, there are none.)
    const { data: places } = await admin.from('course_places').update({ status: 'cancelled', seat: null, held_until: null, cancelled_at: new Date().toISOString(), note: 'Test booking, cleared.' }).eq('demo', true).in('status', ['booked', 'held', 'offered']).select('id');
    const n = (data?.length ?? 0) + (places?.length ?? 0);
    return { ok: true, message: `${n} test ${n === 1 ? 'booking' : 'bookings'} cleared.` };
  } catch (e) {
    return refuse(e);
  }
}

/* ── Signing in and out ─────────────────────────────────────────────────── */

export type SignedIn = { ok: true } | { ok: false; message: string };

/**
 * SIGN IN to the office pages. Anybody can call this — it is the front door —
 * so it gives nothing away: a wrong address, a wrong password and a sign-in
 * that is not staff all get the same answer. Supabase itself slows down
 * repeated guesses.
 */
export async function signIn(input: Record<string, unknown>): Promise<SignedIn> {
  const WRONG = 'That email address and password are not a staff sign-in.';
  const email = line(input?.email, 254).toLowerCase();
  const password = typeof input?.password === 'string' ? input.password : '';
  if (!email || !password || password.length > 200) return { ok: false, message: WRONG };
  const supabase = await createClient();
  if (!supabase) return { ok: false, message: 'Signing in is not set up yet (README, "Setting it up").' };
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) return { ok: false, message: WRONG };
    if (!isStaff(data.user)) {
      await supabase.auth.signOut();
      return { ok: false, message: WRONG };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: 'Signing in did not work just now. Please try again.' };
  }
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect('/office/login');
}

/* ── Who else is staff ──────────────────────────────────────────────────── */

export type StaffRow = { id: string; email: string; me: boolean; lastSeen: string | null };

/** The staff sign-ins, for the list at the foot of the office page. */
export async function listStaff(): Promise<StaffRow[]> {
  try {
    const { me, admin } = await requireStaff();
    const rows: StaffRow[] = [];
    for (let page = 1; page <= 10; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw new Error(error.message);
      for (const u of data.users) if (isStaff(u)) rows.push({ id: u.id, email: u.email ?? '', me: u.id === me.id, lastSeen: u.last_sign_in_at ?? null });
      if (data.users.length < 200) break;
    }
    return rows.sort((a, b) => a.email.localeCompare(b.email));
  } catch {
    return [];
  }
}

/** Find a sign-in by its email address. The project may hold many accounts that are nothing to do with this site. */
async function userByEmail(admin: Awaited<ReturnType<typeof requireStaff>>['admin'], email: string) {
  for (let page = 1; page <= 25; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const hit = data.users.find((u) => (u.email ?? '').toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 200) break;
  }
  return null;
}

/**
 * ADD A MEMBER OF STAFF.
 *
 * THIS SITE SHARES ITS SUPABASE PROJECT WITH THE MEMBERS' PORTAL, so the
 * person may already have a sign-in there. If they have, this only gives
 * that sign-in the "office" mark: their password is left alone and they use
 * the same one here. If they have not, a sign-in is made with a first
 * password the person adding them chooses and passes on (twelve characters
 * at least). A sign-in made here cannot open the members' portal: that needs
 * the portal's own mark, which this site never gives.
 */
export async function addStaff(input: Record<string, unknown>): Promise<Outcome> {
  try {
    const { admin } = await requireStaff();
    const email = line(input?.email, 254).toLowerCase();
    const password = typeof input?.password === 'string' ? input.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, message: 'Please check the email address.' };
    const existing = await userByEmail(admin, email);
    if (existing) {
      if (isStaff(existing)) return { ok: false, message: 'That person is already staff here.' };
      const { error } = await admin.auth.admin.updateUserById(existing.id, { app_metadata: { office: true } });
      if (error) {
        logSupabaseProblem('office, marking a sign-in as staff', { message: error.message });
        return { ok: false, message: 'That could not be added just now. Please try again.' };
      }
      return { ok: true, message: 'Added. They already have a sign-in for the members’ portal, so they use that same email address and password here. The password you typed was not used.' };
    }
    if (password.length < 12 || password.length > 200) return { ok: false, message: 'Choose a password of at least 12 characters. Three or four unrelated words work well.' };
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { office: true } });
    if (error) {
      logSupabaseProblem('office, adding a staff sign-in', { message: error.message });
      return { ok: false, message: 'That could not be added just now. Please try again.' };
    }
    return { ok: true, message: 'Added. Tell them the password yourself; it is not emailed.' };
  } catch (e) {
    return refuse(e);
  }
}

/**
 * REMOVE A MEMBER OF STAFF. Not yourself: so there is always somebody left
 * who can get in.
 *
 * IT TAKES THE "OFFICE" MARK AWAY AND NOTHING ELSE. The account is never
 * deleted, because the same account may be somebody's sign-in to the members'
 * portal, and deleting it would take that away too along with their records
 * there. Without the mark the sign-in opens nothing on this site.
 */
export async function removeStaff(id: string): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, message: 'That sign-in could not be found.' };
    if (id === me.id) return { ok: false, message: 'You cannot remove yourself. Ask another member of staff to do it.' };
    const { data, error: e1 } = await admin.auth.admin.getUserById(id);
    if (e1 || !data.user || !isStaff(data.user)) return { ok: false, message: 'That sign-in could not be found.' };
    const { error } = await admin.auth.admin.updateUserById(id, { app_metadata: { office: false } });
    if (error) {
      logSupabaseProblem('office, removing a staff sign-in', { message: error.message });
      return { ok: false, message: 'That could not be removed just now. Please try again.' };
    }
    return { ok: true, message: 'Removed. That person can no longer open the office pages. Nothing else about their sign-in has changed.' };
  } catch (e) {
    return refuse(e);
  }
}

/* ── Membership applications and course requests ────────────────────────── */

export type EnquiryRow = { id: string; kind: 'membership' | 'course'; subject: string; name: string; email: string; phone: string | null; pairs: [string, string][]; status: 'new' | 'done'; at: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What has been sent in from the website, newest first. `ready` is false until the table exists. */
export async function listEnquiries(): Promise<{ ready: boolean; rows: EnquiryRow[] }> {
  try {
    const { admin } = await requireStaff();
    const { data, error } = await admin.from('site_enquiries').select('id, kind, subject, name, email, phone, details, status, created_at').order('created_at', { ascending: false }).limit(300);
    if (error) return { ready: false, rows: [] };
    return {
      ready: true,
      rows: (data ?? []).map((r) => ({
        id: r.id as string,
        kind: r.kind as EnquiryRow['kind'],
        subject: r.subject as string,
        name: r.name as string,
        email: r.email as string,
        phone: (r.phone as string | null) ?? null,
        pairs: Array.isArray((r.details as { pairs?: unknown })?.pairs) ? ((r.details as { pairs: [string, string][] }).pairs.filter((p) => Array.isArray(p) && typeof p[0] === 'string' && typeof p[1] === 'string') as [string, string][]) : [],
        status: r.status as EnquiryRow['status'],
        at: r.created_at as string,
      })),
    };
  } catch {
    return { ready: false, rows: [] };
  }
}

/** Mark one as dealt with, or put it back. */
export async function setEnquiryDone(id: string, done: boolean): Promise<Outcome> {
  try {
    const { me, admin } = await requireStaff();
    if (typeof id !== 'string' || !UUID.test(id)) return { ok: false, message: 'That entry could not be found.' };
    const { data, error } = await admin.from('site_enquiries').update(done === true ? { status: 'done', handled_at: new Date().toISOString(), handled_by: me.id } : { status: 'new', handled_at: null, handled_by: null }).eq('id', id).select('id');
    if (error || !data || data.length === 0) return { ok: false, message: 'That entry could not be found.' };
    return { ok: true, message: done === true ? 'Marked as dealt with.' : 'Put back among the new ones.' };
  } catch (e) {
    return refuse(e);
  }
}

/**
 * DELETE ONE, for good. For when it has been dealt with and copied to where
 * the club keeps such things: the website should not go on holding somebody's
 * address and date of birth for no reason.
 */
export async function deleteEnquiry(id: string): Promise<Outcome> {
  try {
    const { admin } = await requireStaff();
    if (typeof id !== 'string' || !UUID.test(id)) return { ok: false, message: 'That entry could not be found.' };
    const { data, error } = await admin.from('site_enquiries').delete().eq('id', id).select('id');
    if (error || !data || data.length === 0) return { ok: false, message: 'That entry could not be found.' };
    return { ok: true, message: 'Deleted from the website.' };
  } catch (e) {
    return refuse(e);
  }
}
