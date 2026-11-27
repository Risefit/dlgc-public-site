'use server';

import { adminClient, logSupabaseProblem } from '@/lib/supabase/admin';
import { HOLD_MINUTES, eligibility, productById } from '@/content/fly';
import {
  NoRoom,
  bookableSlot,
  canChange,
  fulfilOrder,
  getOrder,
  getSlot,
  getVoucher,
  newOrderRef,
  newVoucherCode,
  priceFor,
  takeSeats,
  tidyCode,
  todayAtClub,
  validUntil,
} from '@/lib/fly';
import { createCheckout, stripeReady } from '@/lib/stripe';
import { saveEnquiry, type Pair, type Saved } from '@/lib/enquiries';
import { coursePage, courseWeeks } from '@/content/public-site';
import { declarations, medicalChoices, membershipTypes, reducedFees } from '@/content/membership-form';
import { flyAddress, sendOrderEmail } from '@/lib/fly-orders';

/**
 * WHAT A VISITOR CAN DO — buy a flight on a date, buy one as a gift,
 * use a voucher, and change a date.
 *
 * THESE ARE OPEN TO THE WHOLE INTERNET. Nobody is signed in, so each one
 * trusts nothing it is sent:
 *   - the price is worked out here from src/content/fly.ts — a browser never
 *     says what something costs;
 *   - a seat is only ever given by the database, which refuses a seat that is
 *     taken (src/lib/fly.ts);
 *   - a voucher is acted on only by somebody who has its code, which is long
 *     and random;
 *   - an order is only made real by fulfilOrder, after Stripe confirms the
 *     money (src/lib/fly-orders.ts), or on the test page while there is no
 *     Stripe account.
 *
 * Nothing a visitor types is written to a log.
 */

export type Started = { ok: true; go: string } | { ok: false; message: string };
export type Done = { ok: true; go: string } | { ok: false; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^(?=(?:.*\d){6,})[0-9+()\-. ]+$/;
const line = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max + 1) : '');
const para = (x: unknown, max: number) =>
  typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max + 1) : '';

const CLOSED = 'Online booking is not open at the moment. Please ring the office to book.';
const TRY_AGAIN = 'That did not go through. Nothing has been charged. Please try again.';

type Buyer = { name: string; email: string; phone: string | null };
function checkBuyer(raw: Record<string, unknown>): { ok: true; buyer: Buyer } | { ok: false; message: string } {
  // A box no person can see. Only a robot fills it in.
  if (typeof raw.website === 'string' && raw.website.trim() !== '') return { ok: false, message: TRY_AGAIN };
  const name = line(raw.buyerName, 120);
  const email = line(raw.email, 254).toLowerCase();
  const phone = line(raw.phone, 40);
  if (name.length < 2 || name.length > 120) return { ok: false, message: 'Please give your name.' };
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, message: 'Please check your email address. Your confirmation is sent there.' };
  if (phone && (!PHONE.test(phone) || phone.length > 40)) return { ok: false, message: 'Please check the telephone number, or leave it empty.' };
  return { ok: true, buyer: { name, email, phone: phone || null } };
}

/** Everybody flying has to meet the club's limits; the buyer says so before paying. */
const allTicked = (x: unknown) => Array.isArray(x) && eligibility.every((e) => x.includes(e.id));
const NOT_ELIGIBLE = 'Please confirm that everybody flying meets each of the limits. If you are not sure, ring the office before you book.';

async function notTooMany(admin: NonNullable<ReturnType<typeof adminClient>>, email: string) {
  const since = new Date(Date.now() - 30 * 60_000).toISOString();
  const { count } = await admin.from('fly_orders').select('id', { count: 'exact', head: true }).eq('buyer_email', email).eq('status', 'pending').gte('created_at', since);
  return (count ?? 0) < 6;
}

/** Send the buyer off to pay: Stripe's page, or the test page while there is no Stripe account. */
async function toPayment(admin: NonNullable<ReturnType<typeof adminClient>>, order: { id: string; ref: string; kind: 'dated' | 'gift' }, p: { name: string; unit: number; quantity: number; email: string; description: string }): Promise<string> {
  if (!stripeReady()) return `/pay/${order.id}`;
  const at = flyAddress();
  const session = await createCheckout({
    orderId: order.id,
    ref: order.ref,
    name: p.name,
    description: p.description,
    unitPence: p.unit,
    quantity: p.quantity,
    email: p.email,
    successUrl: `${at}/thanks?order=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${at}/${order.kind === 'gift' ? 'gift' : 'book'}?stopped=1`,
    minutes: HOLD_MINUTES,
  });
  if (!session.url) throw new Error('stripe-refused');
  const { error } = await admin.from('fly_orders').update({ stripe_session: session.id }).eq('id', order.id);
  if (error) throw new Error(error.message);
  return session.url;
}

/** BUY A FLIGHT ON A DATE: keep the seats, then go and pay. */
export async function startDatedOrder(input: Record<string, unknown>): Promise<Started> {
  const admin = adminClient();
  if (!admin) return { ok: false, message: CLOSED };
  const raw = input && typeof input === 'object' ? input : {};
  const who = checkBuyer(raw);
  if (!who.ok) return who;
  const price = priceFor(raw.product, raw.quantity);
  if (!price.ok) return price;
  if (!allTicked(raw.eligible)) return { ok: false, message: NOT_ELIGIBLE };
  const flyers = (Array.isArray(raw.flyers) ? raw.flyers : []).slice(0, price.quantity).map((f) => line(f, 120));
  if (flyers.length !== price.quantity || flyers.some((f) => f.length < 2 || f.length > 120)) {
    return { ok: false, message: price.quantity === 1 ? 'Please give the name of the person flying.' : 'Please give the name of each person flying.' };
  }

  let orderId: string | null = null;
  try {
    if (!(await notTooMany(admin, who.buyer.email))) return { ok: false, message: 'You have several bookings part-way through. Finish one, or wait half an hour and try again.' };
    const slot = await bookableSlot(admin, raw.slotId);
    const ref = newOrderRef();
    const { data: made, error } = await admin
      .from('fly_orders')
      .insert({ ref, kind: 'dated', product: price.product.id, quantity: price.quantity, amount_pence: price.amount, buyer_name: who.buyer.name, buyer_email: who.buyer.email, buyer_phone: who.buyer.phone })
      .select('id')
      .single();
    if (error || !made) throw new Error(error?.message ?? 'no order');
    orderId = made.id as string;
    const id = orderId;

    const heldUntil = new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();
    await takeSeats(
      admin,
      slot,
      price.quantity,
      async (seat, n) => {
        const { error: e } = await admin.from('fly_vouchers').insert({
          code: newVoucherCode(),
          order_id: id,
          product: price.product.id,
          for_name: flyers[n],
          email: who.buyer.email,
          phone: who.buyer.phone,
          status: 'held',
          slot_id: slot.id,
          seat,
          held_until: heldUntil,
          valid_until: validUntil(),
        });
        if (!e) return 'ok';
        if (e.code === '23505') return 'taken';
        throw new Error(e.message);
      },
      async () => {
        await admin.from('fly_vouchers').delete().eq('order_id', id).eq('status', 'held');
      },
    );

    const go = await toPayment(admin, { id, ref, kind: 'dated' }, { name: price.product.name, unit: price.product.pricePence, quantity: price.quantity, email: who.buyer.email, description: `${slot.day} ${slot.session}` });
    return { ok: true, go };
  } catch (e) {
    if (orderId) {
      // Nothing was paid: give the seats back and close the order.
      await admin.from('fly_vouchers').delete().eq('order_id', orderId).eq('status', 'held');
      await admin.from('fly_orders').update({ status: 'expired' }).eq('id', orderId).eq('status', 'pending');
    }
    if (e instanceof NoRoom) return { ok: false, message: e.message };
    logSupabaseProblem('flight sales, starting a booking', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: e instanceof Error && /fly_|schema cache|does not exist/.test(e.message) ? CLOSED : TRY_AGAIN };
  }
}

/** BUY A FLIGHT AS A GIFT: nothing to keep, just go and pay. The voucher is made when the money arrives. */
export async function startGiftOrder(input: Record<string, unknown>): Promise<Started> {
  const admin = adminClient();
  if (!admin) return { ok: false, message: CLOSED };
  const raw = input && typeof input === 'object' ? input : {};
  const who = checkBuyer(raw);
  if (!who.ok) return who;
  const price = priceFor(raw.product, raw.quantity);
  if (!price.ok) return price;
  const message = para(raw.message, 400);
  if (message.length > 400) return { ok: false, message: 'Please shorten the message: it can be up to 400 characters.' };

  let orderId: string | null = null;
  try {
    if (!(await notTooMany(admin, who.buyer.email))) return { ok: false, message: 'You have several purchases part-way through. Finish one, or wait half an hour and try again.' };
    const ref = newOrderRef();
    const { data: made, error } = await admin
      .from('fly_orders')
      .insert({ ref, kind: 'gift', product: price.product.id, quantity: price.quantity, amount_pence: price.amount, buyer_name: who.buyer.name, buyer_email: who.buyer.email, buyer_phone: who.buyer.phone, gift_message: message || null })
      .select('id')
      .single();
    if (error || !made) throw new Error(error?.message ?? 'no order');
    orderId = made.id as string;
    const go = await toPayment(admin, { id: orderId, ref, kind: 'gift' }, { name: `${price.product.name} — gift voucher`, unit: price.product.pricePence, quantity: price.quantity, email: who.buyer.email, description: 'Valid for twelve months' });
    return { ok: true, go };
  } catch (e) {
    if (orderId) await admin.from('fly_orders').update({ status: 'expired' }).eq('id', orderId).eq('status', 'pending');
    logSupabaseProblem('flight sales, starting a gift', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: e instanceof Error && /fly_|schema cache|does not exist/.test(e.message) ? CLOSED : TRY_AGAIN };
  }
}

/**
 * THE TEST PAGE'S "PAY" BUTTON. Works only while the club has no Stripe
 * account: the moment STRIPE_SECRET_KEY exists this refuses, so it can never
 * be a way to fly without paying. Everything it makes is marked as a test.
 */
export async function completeTestPayment(orderId: string): Promise<Done> {
  const admin = adminClient();
  if (!admin || stripeReady()) return { ok: false, message: 'Test payments are switched off.' };
  try {
    const order = await getOrder(admin, orderId);
    if (!order || order.status !== 'pending') return { ok: false, message: 'That order has already been dealt with, or its time ran out. Please start again.' };
    const done = await fulfilOrder(admin, order.id, { demo: true });
    if (done) await sendOrderEmail(admin, done);
    return { ok: true, go: `/thanks?order=${order.id}` };
  } catch (e) {
    logSupabaseProblem('flight sales, test payment', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: TRY_AGAIN };
  }
}

/**
 * USE A VOUCHER, OR CHANGE A DATE: put the voucher with this code into a seat
 * in the chosen session. Whoever has the code may do it — that is what the
 * code is for. The move is one change in the database, so the old seat is
 * given up only if the new one was really got.
 */
export async function bookVoucher(input: Record<string, unknown>): Promise<Done> {
  const admin = adminClient();
  if (!admin) return { ok: false, message: CLOSED };
  const raw = input && typeof input === 'object' ? input : {};
  const code = tidyCode(raw.code);
  if (!code) return { ok: false, message: 'Please check the voucher code.' };
  try {
    const v = await getVoucher(admin, code);
    if (!v || v.status === 'void' || v.status === 'held') return { ok: false, message: 'That voucher code is not one we know. Check it, or ring the office.' };
    if (v.status === 'flown') return { ok: false, message: 'That voucher has already been flown.' };
    if (v.valid_until < todayAtClub()) return { ok: false, message: 'That voucher has run out. Ring the office and we will see what we can do.' };
    const moving = v.status === 'booked';
    const from = await getSlot(admin, v.slot_id);
    if (moving && !canChange(v, from)) return { ok: false, message: 'It is too close to your flight to change the date online. Please ring the office.' };

    let name = v.for_name ?? '';
    let email = v.email;
    let phone = v.phone;
    if (!moving) {
      // First booking: who is flying, that they meet the limits, and how to reach them.
      if (!allTicked(raw.eligible)) return { ok: false, message: NOT_ELIGIBLE };
      name = line(raw.flyer, 120);
      if (name.length < 2 || name.length > 120) return { ok: false, message: 'Please give the name of the person flying.' };
      const e = line(raw.email, 254).toLowerCase();
      if (!EMAIL.test(e) || e.length > 254) return { ok: false, message: 'Please check your email address. Your confirmation is sent there.' };
      const p = line(raw.phone, 40);
      if (p && (!PHONE.test(p) || p.length > 40)) return { ok: false, message: 'Please check the telephone number, or leave it empty.' };
      email = e;
      phone = p || null;
    }

    const slot = await bookableSlot(admin, raw.slotId);
    if (moving && slot.id === v.slot_id) return { ok: true, go: `/v/${code}` };
    await takeSeats(
      admin,
      slot,
      1,
      async (seat) => {
        const { data, error } = await admin
          .from('fly_vouchers')
          .update({ status: 'booked', slot_id: slot.id, seat, booked_at: new Date().toISOString(), for_name: name, email, phone, rebook: false, changes: moving ? v.changes + 1 : v.changes })
          .eq('code', code)
          .eq('status', v.status)
          .select('code');
        if (error) {
          if (error.code === '23505') return 'taken';
          throw new Error(error.message);
        }
        if (!data || data.length === 0) throw new NoRoom('That voucher has just been changed somewhere else. Reload the page.');
        return 'ok';
      },
      async () => {},
    );
    return { ok: true, go: `/v/${code}?booked=1` };
  } catch (e) {
    if (e instanceof NoRoom) return { ok: false, message: e.message };
    logSupabaseProblem('flight sales, booking a voucher', { message: e instanceof Error ? e.message : undefined });
    return { ok: false, message: 'That could not be booked just now. Nothing has changed. Please try again.' };
  }
}

/** Is this a voucher we know, and what state is it in? For the "use a voucher" page. Says nothing about whose it is. */
export async function checkVoucher(codeIn: string): Promise<{ ok: true; code: string; product: string } | { ok: false; message: string }> {
  const admin = adminClient();
  if (!admin) return { ok: false, message: CLOSED };
  const code = tidyCode(codeIn);
  if (!code) return { ok: false, message: 'A voucher code looks like FLY-ABCDE-FGHJK-MNPQR. Please check yours.' };
  try {
    const v = await getVoucher(admin, code);
    if (!v || v.status === 'void' || v.status === 'held') return { ok: false, message: 'That voucher code is not one we know. Check it, or ring the office.' };
    return { ok: true, code, product: productById(v.product)?.name ?? 'Flight' };
  } catch {
    return { ok: false, message: 'Vouchers cannot be checked just now. Please try again.' };
  }
}

/* ── Asking for a place on a course, and applying for membership ────────── */

const yes = (x: unknown) => x === true || x === 'yes';

/**
 * ASK FOR A PLACE ON A COURSE, or to be told when its dates are announced.
 * It is a note to the office, not a booking: no place is kept and nothing is
 * paid. Which courses and weeks exist comes from the site's own content,
 * never from what the browser sends.
 */
export async function sendCourseEnquiry(input: Record<string, unknown>): Promise<Saved> {
  const raw = input && typeof input === 'object' ? input : {};
  if (typeof raw.website === 'string' && raw.website.trim() !== '') return { ok: false, message: 'That did not go through. Please try again in a minute.' };
  const course = coursePage(String(raw.course ?? ''));
  if (!course) return { ok: false, message: 'That course could not be found.' };
  const name = line(raw.name, 120);
  const email = line(raw.email, 254).toLowerCase();
  const phone = line(raw.phone, 40);
  const people = Number(raw.people);
  const note = para(raw.note, 1000);
  if (name.length < 2 || name.length > 120) return { ok: false, message: 'Please give your name.' };
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, message: 'Please check your email address. We reply to it.' };
  if (phone && (!PHONE.test(phone) || phone.length > 40)) return { ok: false, message: 'Please check the telephone number, or leave it empty.' };
  if (!Number.isInteger(people) || people < 1 || people > 6) return { ok: false, message: 'Please say how many places, from 1 to 6.' };
  if (note.length > 1000) return { ok: false, message: 'Please shorten your note: it can be up to 1,000 characters.' };
  const pairs: Pair[] = [['Course', course.title]];
  let subject = course.title;
  if (course.slug === 'five-day') {
    const week = courseWeeks().find((w) => w.start === raw.week);
    if (!week) return { ok: false, message: 'Please choose one of the course weeks.' };
    pairs.push(['Week', week.label]);
    subject = `${course.title}, ${week.label}`;
  }
  pairs.push(['How many places', String(people)]);
  if (yes(raw.under18)) pairs.push(['Anybody under 18', 'Yes']);
  if (note) pairs.push(['Note', note]);
  return saveEnquiry(adminClient(), { kind: 'course', subject, name, email, phone: phone || null, pairs });
}

/**
 * APPLY FOR MEMBERSHIP — the club's paper form, sent from the website. Every
 * answer is checked here, the declarations must all be agreed to, and an
 * applicant under 18 needs a parent or guardian's consent. It goes to the
 * office and nowhere else; nothing is paid.
 */
export async function sendMembershipApplication(input: Record<string, unknown>): Promise<Saved> {
  const raw = input && typeof input === 'object' ? input : {};
  if (typeof raw.website === 'string' && raw.website.trim() !== '') return { ok: false, message: 'That did not go through. Please try again in a minute.' };
  const f = (k: string, max = 120) => line(raw[k], max);
  const need = (value: string, what: string, max = 120): string | null => (value.length < 1 ? `Please give ${what}.` : value.length > max ? `Please shorten ${what}.` : null);

  const surname = f('surname');
  const forename = f('forename');
  const email = f('email', 254).toLowerCase();
  const phones = { mobile: f('mobile', 40), home: f('homePhone', 40), work: f('workPhone', 40) };
  const dob = f('dob', 10);
  const address = para(raw.address, 400);
  const postcode = f('postcode', 12);
  const problem =
    need(surname, 'your surname') ??
    need(forename, 'your preferred forename') ??
    need(address, 'your address', 400) ??
    need(postcode, 'your postcode', 12) ??
    need(f('emergencyName'), 'the name of your emergency contact, and their relationship to you') ??
    need(f('emergencyPhone', 40), 'a telephone number for your emergency contact', 40);
  if (problem) return { ok: false, message: problem };
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, message: 'Please check your email address. The office replies to it.' };
  for (const p of [...Object.values(phones), f('emergencyPhone', 40)]) if (p && (!PHONE.test(p) || p.length > 40)) return { ok: false, message: 'Please check the telephone numbers.' };
  if (!phones.mobile && !phones.home && !phones.work) return { ok: false, message: 'Please give at least one telephone number.' };
  const born = /^\d{4}-\d{2}-\d{2}$/.test(dob) ? new Date(`${dob}T12:00:00Z`) : null;
  const today = new Date();
  if (!born || Number.isNaN(born.getTime()) || born > today || born.getUTCFullYear() < 1900) return { ok: false, message: 'Please give your date of birth.' };
  let age = today.getUTCFullYear() - born.getUTCFullYear();
  if (today.getUTCMonth() < born.getUTCMonth() || (today.getUTCMonth() === born.getUTCMonth() && today.getUTCDate() < born.getUTCDate())) age -= 1;

  const type = membershipTypes.find((t) => t === raw.membershipType);
  const reduced = reducedFees.find((t) => t === raw.reducedFee) ?? 'None';
  if (!type) return { ok: false, message: 'Please choose which flying membership type you are applying for.' };
  const agreed = Array.isArray(raw.agreed) ? raw.agreed : [];
  if (!declarations.every((_, i) => agreed.includes(i))) return { ok: false, message: 'Please read and tick each of declarations 1 to 3.' };
  const medical = medicalChoices.find((m) => m.id === raw.medical);
  if (!medical) return { ok: false, message: 'Please choose one of the two statements in declaration 4.' };
  if (!yes(raw.soloUnderstood)) return { ok: false, message: 'Please tick declaration 5, about the medical declaration needed before flying solo.' };
  const signed = f('signed');
  if (signed.length < 3) return { ok: false, message: 'Please type your full name to sign the application.' };
  const guardian = f('guardianName');
  if (age < 18 && (!yes(raw.guardianConsent) || guardian.length < 3)) return { ok: false, message: 'Applicants under 18 need a parent or guardian to give their consent and their name.' };
  const long = [para(raw.help, 1500), f('certificates', 300), f('types', 300), f('sites', 300), f('heard', 300), f('emergencyAddress', 400), f('occupation')];
  if (long[0].length > 1500 || long.slice(1, 6).some((x, i) => x.length > [300, 300, 300, 300, 400][i])) return { ok: false, message: 'One of your answers is too long. Please shorten it.' };

  const yn = (k: string) => (raw[k] === 'yes' ? 'Yes' : raw[k] === 'no' ? 'No' : '');
  const all: Pair[] = [
    ['Flying membership type', type],
    ['Reduced fee applicable', reduced],
    ['Title', f('title', 20)],
    ['Surname', surname],
    ['Initials', f('initials', 12)],
    ['Preferred forename', forename],
    ['Date of birth', `${born.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} (${age})`],
    ['Occupation', f('occupation')],
    ['Address', address],
    ['Postcode', postcode.toUpperCase()],
    ['E-mail', email],
    ['Mobile', phones.mobile],
    ['Home phone', phones.home],
    ['Work phone', phones.work],
    ['Emergency contact: name, relationship', f('emergencyName')],
    ['Emergency contact: phone', f('emergencyPhone', 40)],
    ['Emergency contact: address (if not as above)', f('emergencyAddress', 400)],
    ['Declarations 1 to 3', 'Agreed'],
    ['Declaration 4 (medical)', medical.text],
    ['Declaration 5 (solo medical)', 'Understood'],
    ['Solo medical declaration already held', yn('soloHeld')],
    ['Signed (typed)', signed],
    ...(age < 18 ? ([['Parent or guardian’s consent', `Given by ${guardian}`]] as Pair[]) : []),
    ['Gliding certificates held', f('certificates', 300)],
    ['Glider types flown', f('types', 300)],
    ['Hours', f('hours', 20)],
    ['Launches', f('launches', 20)],
    ['Power hours', f('powerHours', 20)],
    ['Sites flown', f('sites', 300)],
    ['Last regular gliding (date)', f('lastGliding', 40)],
    ['Instructor rating', yn('instructor')],
    ['Can you help?', para(raw.help, 1500)],
    ['First Aid Certificate', yn('firstAid')],
    ['How did you hear of us?', f('heard', 300)],
  ];
  const pairs = all.filter(([, answer]) => answer !== '');
  const name = `${forename} ${surname}`.slice(0, 120);
  return saveEnquiry(adminClient(), { kind: 'membership', subject: reduced === 'None' ? type : `${type} (${reduced})`, name, email, phone: phones.mobile || phones.home || phones.work || null, pairs });
}
