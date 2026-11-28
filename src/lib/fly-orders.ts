import type { SupabaseClient } from '@supabase/supabase-js';
import { club, pounds, productById } from '@/content/fly';
import { money, runByKey } from '@/content/courses';
import { fulfilOrder, getOrder, getSlot, longDay, sessionLabel, vouchersOf, type Order } from '@/lib/fly';
import { bookCoursePlaces } from '@/lib/courses';
import { sendCourseConfirmation } from '@/lib/course-mail';
import { getCheckout, stripeReady } from '@/lib/stripe';
import { emailFacts, esc, mailReady, siteAddress, sendMail } from '@/lib/mail';
import { logSupabaseProblem } from '@/lib/supabase/admin';

/**
 * WHAT HAPPENS WHEN MONEY ARRIVES — used by the webhook (Stripe telling the
 * server) and by the thank-you page (the customer coming back). Both end up
 * here, and both ASK STRIPE before anything is booked.
 *
 * Server only.
 */

/** Where the public pages live, for links in emails and for Stripe to send people back to. No trailing slash. */
export const flyAddress = () => siteAddress();

/**
 * MAKE A PAID ORDER REAL, whatever it was for: a flight's seats become
 * bookings, a gift's vouchers are made, a course's places become bookings.
 * Safe to call twice. The only two callers are `confirmFromStripe` below
 * (after Stripe has said the money arrived) and the stand-in pay page that
 * exists only while there is no Stripe key.
 */
export const fulfil = (admin: SupabaseClient, orderId: string, how: { demo?: boolean; stripeSession?: string }) => fulfilOrder(admin, orderId, how, (order) => bookCoursePlaces(admin, order));

/** What an order was for, in a few words: "Glider Flight Experience × 2", "Deposit: Solo in Summer, Mon 26 July to Sun 22 August 2027". */
export function orderTitle(order: Order): string {
  const times = order.quantity > 1 ? ` × ${order.quantity}` : '';
  if (order.kind === 'course') {
    const run = runByKey(order.course);
    return `Deposit: ${run ? `${run.name}, ${run.label}` : 'gliding course'}${times}`;
  }
  return `${productById(order.product)?.name ?? 'Flight'}${order.kind === 'gift' ? ' gift voucher' : ''}${times}`;
}
/** An amount as the site writes it: £119, £1,600, £12.50. */
export const paidAmount = (order: Order) => (order.kind === 'course' ? money(order.amount_pence) : pounds(order.amount_pence));

/**
 * THE RECEIPT for a paid order: what, how much, when, to whom. The same rows
 * go in the confirmation email and on the thank-you page.
 */
export function receiptRows(order: Order): [string, string][] {
  const when = order.paid_at ? new Date(order.paid_at).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/London' }) : '';
  return [
    ['Reference', order.ref],
    ['For', orderTitle(order)],
    ['Amount paid', `${paidAmount(order)}${order.demo ? ' (TEST: no money was taken)' : ''}`],
    ...(when ? ([['Paid on', when]] as [string, string][]) : []),
    ['Paid by', order.buyer_name],
    ['Paid to', `${club.name}, ${club.place}`],
    ...(order.demo ? [] : ([['How', 'Online, through Stripe']] as [string, string][])),
  ];
}

/**
 * Check one Stripe payment page against our own order, and if it is paid in
 * full for that order, make the order real. Returns the order as it now
 * stands, or null if the session is not one of ours.
 */
export async function confirmFromStripe(admin: SupabaseClient, sessionId: string): Promise<Order | null> {
  if (!stripeReady() || !/^cs_[A-Za-z0-9_]{8,200}$/.test(sessionId)) return null;
  const session = await getCheckout(sessionId);
  const order = await getOrder(admin, session.client_reference_id);
  // It must be the very payment page we made for this order.
  if (!order || order.stripe_session !== session.id) return null;
  if (order.status !== 'pending') return order;
  const paidInFull = session.payment_status === 'paid' && session.amount_total === order.amount_pence && (session.currency ?? '').toLowerCase() === 'gbp';
  if (!paidInFull) return order;
  const done = await fulfil(admin, order.id, { stripeSession: session.id });
  if (done) await sendOrderEmail(admin, done);
  return done;
}

/** Stripe's payment page ran out of time, or was abandoned: give the seats back. */
export async function releaseOrder(admin: SupabaseClient, sessionId: string) {
  const { data } = await admin.from('fly_orders').update({ status: 'expired' }).eq('stripe_session', sessionId).eq('status', 'pending').select('id');
  for (const o of data ?? []) {
    await admin.from('fly_vouchers').update({ status: 'void', slot_id: null, seat: null }).eq('order_id', o.id as string).eq('status', 'held');
    // A course place being paid for goes back on sale. (A place offered from the waiting list stays offered until its own time runs out.)
    await admin.from('course_places').delete().eq('order_id', o.id as string).eq('status', 'held');
  }
}

/**
 * The confirmation a buyer is emailed: what they bought, and a link for each
 * flight (the link is the voucher — it opens the booking, or lets whoever has
 * it choose a date). Sent once. If the club's email is not set up, nothing is
 * sent and the thank-you page, which shows the same links, is the receipt.
 */
export async function sendOrderEmail(admin: SupabaseClient, order: Order): Promise<boolean> {
  if (!mailReady() || order.emailed || order.status !== 'paid') return false;
  if (order.kind === 'course') return sendCourseConfirmation(admin, order, receiptRows(order));
  try {
    const vouchers = (await vouchersOf(admin, order.id)).filter((v) => v.status !== 'void');
    const product = productById(order.product);
    const at = flyAddress();
    const lines: string[] = [];
    const cards: string[] = [];
    for (const v of vouchers) {
      const slot = await getSlot(admin, v.slot_id);
      const link = `${at}/v/${v.code}`;
      const what = slot ? `${longDay(slot.day)}, ${sessionLabel(slot.session).toLowerCase()}${v.for_name ? ` — ${v.for_name}` : ''}` : 'Date still to choose';
      lines.push(what, slot ? `Your booking (change the date here): ${link}` : `Voucher (choose a date here): ${link}`, '');
      cards.push(
        `<div style="border:1px solid #D5DEEA;border-radius:12px;padding:18px;margin:0 0 14px"><p style="margin:0 0 10px;font-size:18px;font-weight:bold;color:#123A5C">${esc(what)}</p><a href="${esc(link)}" style="display:inline-block;background:#123A5C;color:#ffffff;font-weight:bold;text-decoration:none;padding:12px 20px;border-radius:999px">${slot ? 'Open my booking' : 'Open the voucher'}</a></div>`,
      );
    }
    const dated = vouchers.some((v) => v.slot_id);
    const subject = dated ? `You are booked to fly — ${order.ref}` : `Your gliding voucher${vouchers.length > 1 ? 's' : ''} — ${order.ref}`;
    const intro = dated
      ? `Thank you. Your ${product?.name ?? 'flight'} at Camphill is booked.`
      : `Thank you. Here ${vouchers.length > 1 ? 'are your vouchers' : 'is your voucher'} for the ${product?.name ?? 'flight'} at Camphill. Print or forward the link; whoever has it chooses the date.`;
    const receipt = receiptRows(order);
    const help = `Questions: ${club.office.tel} (${club.office.hours}) or ${club.email}.`;
    const text = [`Dear ${order.buyer_name.split(' ')[0]},`, '', intro, '', ...lines, 'RECEIPT', ...receipt.map(([k, v]) => `${k}: ${v}`), '', 'If we cannot fly because of the weather, you choose another date online, free.', '', help, '', club.name, club.place].join('\n');
    const html = `<!doctype html><html lang="en"><body style="margin:0;padding:24px;background:#EEF2F7;font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.5;color:#0E1F2E"><div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px"><p style="margin:0 0 14px">Dear ${esc(order.buyer_name.split(' ')[0])},</p><p style="margin:0 0 18px">${esc(intro)}</p>${cards.join('')}${emailFacts('Receipt', receipt)}<p style="margin:0 0 10px">If we cannot fly because of the weather, you choose another date online, free.</p><p style="margin:0 0 10px;color:#33485A">${esc(help)}</p><p style="margin:18px 0 0;color:#33485A">${esc(club.name)}<br>${esc(club.place)}</p></div></body></html>`;
    const sent = await sendMail({ to: order.buyer_email, subject, text, html });
    if (!sent.ok) return false;
    await admin.from('fly_orders').update({ emailed: true }).eq('id', order.id);
    return true;
  } catch (e) {
    logSupabaseProblem('flight sales, sending the confirmation', { message: e instanceof Error ? e.message : undefined });
    return false;
  }
}

/**
 * Tell somebody their flight has been cancelled by the club, with the link to
 * choose another date. Returns false if there is no address or no email set up
 * — the Flights page then shows a telephone number to ring instead.
 */
export async function sendCancelledEmail(v: { code: string; email: string | null; for_name: string | null }, day: string, session: string): Promise<boolean> {
  if (!mailReady() || !v.email) return false;
  const link = `${flyAddress()}/redeem?code=${v.code}`;
  const first = (v.for_name ?? '').split(' ')[0] || 'there';
  const when = `${longDay(day)} (${sessionLabel(session).toLowerCase()})`;
  const text = [
    `Dear ${first},`,
    '',
    `We are sorry: we have had to cancel flying on ${when}. Gliding depends on the weather and we will not fly you unless it is safe.`,
    '',
    'Your flight is still yours. Choose another date here, at no cost:',
    link,
    '',
    `Or ring the office: ${club.office.tel} (${club.office.hours}).`,
    '',
    club.name,
  ].join('\n');
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:24px;background:#EEF2F7;font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.5;color:#0E1F2E"><div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px"><p style="margin:0 0 14px">Dear ${esc(first)},</p><p style="margin:0 0 14px">We are sorry: we have had to cancel flying on <strong>${esc(when)}</strong>. Gliding depends on the weather and we will not fly you unless it is safe.</p><p style="margin:0 0 18px">Your flight is still yours. Choose another date, at no cost:</p><a href="${esc(link)}" style="display:inline-block;background:#123A5C;color:#ffffff;font-weight:bold;text-decoration:none;padding:13px 22px;border-radius:999px">Choose a new date</a><p style="margin:18px 0 0;color:#33485A">Or ring the office: ${esc(club.office.tel)} (${esc(club.office.hours)}).</p><p style="margin:18px 0 0;color:#33485A">${esc(club.name)}</p></div></body></html>`;
  const sent = await sendMail({ to: v.email, subject: `Your glider flight on ${longDay(day).replace(/ \d{4}$/, '')} — please choose a new date`, text, html });
  return sent.ok;
}
