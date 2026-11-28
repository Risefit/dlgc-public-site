import type { SupabaseClient } from '@supabase/supabase-js';
import { club } from '@/content/fly';
import { DEPOSIT_KEPT_DAYS, OFFER_DAYS, depositTerms, money, runByKey } from '@/content/courses';
import { placesOf, type Place } from '@/lib/courses';
import { type Order } from '@/lib/fly';
import { emailButton, emailFacts, emailPara, emailShell, mailReady, notifyOffice, sendMail, siteAddress } from '@/lib/mail';
import { logSupabaseProblem } from '@/lib/supabase/admin';

/**
 * THE EMAILS ABOUT COURSES — the confirmation and receipt when a deposit is
 * paid, "you are on the waiting list", "a place has come free", and "your
 * place has been cancelled".
 *
 * Each goes to the person it is about and to nobody else. If the club's
 * email is not set up nothing is sent, and the pages themselves say what the
 * email would have said. Server only.
 */

const help = () => `Questions: ${club.email}, or ${club.office.tel} (${club.office.hours}).`;
const sign = () => [club.name, club.place];
const first = (name: string | null | undefined) => (name ?? '').trim().split(' ')[0] || 'there';
const placeLink = (token: string) => `${siteAddress()}/courses/place/${token}`;
const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });

/**
 * A DEPOSIT HAS BEEN PAID: the confirmation and the receipt, in one email, to
 * the buyer. Sent once. `receipt` is handed in by the payment code
 * (src/lib/fly-orders.ts), so every receipt on the site is made the same way.
 */
export async function sendCourseConfirmation(admin: SupabaseClient, order: Order, receipt: [string, string][]): Promise<boolean> {
  if (!mailReady() || order.emailed || order.status !== 'paid') return false;
  try {
    const run = runByKey(order.course);
    const places = (await placesOf(admin, order.id)).filter((p) => p.status === 'booked' || p.status === 'waiting');
    const booked = places.filter((p) => p.status === 'booked');
    const what = run ? `${run.name}, ${run.label}` : 'your gliding course';
    const terms = run ? depositTerms(run) : [];
    const balance = run ? money((run.pricePence - run.depositPence) * Math.max(1, booked.length)) : '';
    const intro =
      booked.length === places.length
        ? `Thank you. ${booked.length === 1 ? 'Your place is' : `Your ${booked.length} places are`} booked on ${what}.`
        : `Thank you. Your deposit has arrived, but the course filled while you were paying. The office will be in touch straight away to find you a place or refund you in full.`;
    const who = booked.map((p) => p.for_name).join(', ');
    const details: [string, string][] = [
      ['Course', run?.name ?? 'Gliding course'],
      ...(run ? ([['Dates', run.label]] as [string, string][]) : []),
      ...(who ? ([[booked.length === 1 ? 'Place for' : 'Places for', who]] as [string, string][]) : []),
      ...(run && booked.length > 0 ? ([['Still to pay', `${balance} (the balance, paid to the club separately)`]] as [string, string][]) : []),
    ];
    const text = [
      `Dear ${first(order.buyer_name)},`,
      '',
      intro,
      '',
      ...details.map(([k, v]) => `${k}: ${v}`),
      '',
      'RECEIPT',
      ...receipt.map(([k, v]) => `${k}: ${v}`),
      '',
      ...terms,
      '',
      ...booked.map((p) => `${p.for_name}'s place: ${placeLink(p.token)}`),
      '',
      `To cancel a place, email the office at ${club.email}.`,
      help(),
      '',
      ...sign(),
    ].join('\n');
    const html = emailShell(
      [
        emailPara(`Dear ${first(order.buyer_name)},`),
        emailPara(intro),
        emailFacts('Your booking', details),
        emailFacts('Receipt', receipt),
        ...terms.map((t) => emailPara(t)),
        ...booked.map((p) => emailButton(placeLink(p.token), booked.length === 1 ? 'Open my place' : `Open ${p.for_name}'s place`)),
        emailPara(`To cancel a place, email the office at ${club.email}.`, true),
        emailPara(help(), true),
        emailPara(sign().join(', '), true),
      ].join(''),
    );
    const sent = await sendMail({ to: order.buyer_email, subject: `You are booked: ${run?.name ?? 'gliding course'} (${order.ref})`, text, html });
    if (!sent.ok) return false;
    await admin.from('fly_orders').update({ emailed: true }).eq('id', order.id);
    await notifyOffice('New on the website: a course booking', `A deposit has been paid for ${booked.length || order.quantity} ${(booked.length || order.quantity) === 1 ? 'place' : 'places'} on ${what} (${order.ref}).`);
    return true;
  } catch (e) {
    logSupabaseProblem('courses, sending the confirmation', { message: e instanceof Error ? e.message : undefined });
    return false;
  }
}

/** "You are on the waiting list": one email for everybody a person has just put on it. */
export async function sendWaitingEmail(to: string, name: string, runKey: string, places: { for_name: string; token: string }[], position: number): Promise<boolean> {
  if (!mailReady() || places.length === 0) return false;
  const run = runByKey(runKey);
  if (!run) return false;
  const what = `${run.name}, ${run.label}`;
  const intro = `${places.length === 1 ? 'You are' : `Your ${places.length} names are`} on the waiting list for ${what}. ${places.length === 1 ? `You are number ${position} on the list.` : `The first is number ${position} on the list.`}`;
  const next = `Nothing has been charged. If a place comes free we will email you a link to take it by paying the ${money(run.depositPence)} deposit; the place is kept for you for ${OFFER_DAYS} days.`;
  const text = [`Dear ${first(name)},`, '', intro, '', next, '', ...places.map((p) => `${p.for_name}: ${placeLink(p.token)}`), '', 'Each link shows where that person stands on the list, and lets you come off it.', '', help(), '', ...sign()].join('\n');
  const html = emailShell(
    [emailPara(`Dear ${first(name)},`), emailPara(intro), emailPara(next), ...places.map((p) => emailButton(placeLink(p.token), places.length === 1 ? 'See my place on the list' : `${p.for_name}: place on the list`)), emailPara(help(), true), emailPara(sign().join(', '), true)].join(''),
  );
  const sent = await sendMail({ to, subject: `You are on the waiting list: ${run.name}`, text, html });
  if (sent.ok) await notifyOffice('New on the website: a course waiting list', `${places.length === 1 ? 'Somebody has' : `${places.length} people have`} joined the waiting list for ${what}.`);
  return sent.ok;
}

/** "A place has come free": the offer, with the link to pay and the day it runs out. */
export async function sendOfferEmail(p: Place): Promise<boolean> {
  const run = runByKey(p.course);
  if (!mailReady() || !p.email || !run || !p.held_until) return false;
  const until = longDate(p.held_until);
  const intro = `A place has come free on ${run.name}, ${run.label}, and it is yours if you would like it${p.for_name && p.for_name !== p.buyer_name ? ` (for ${p.for_name})` : ''}.`;
  const how = `To take it, pay the ${money(run.depositPence)} deposit online by the end of ${until}. After that it is offered to the next person on the list.`;
  const text = [`Dear ${first(p.buyer_name ?? p.for_name)},`, '', intro, '', how, '', placeLink(p.token), '', ...depositTerms(run), '', 'If you no longer want it, the same link lets you say so.', '', help(), '', ...sign()].join('\n');
  const html = emailShell(
    [emailPara(`Dear ${first(p.buyer_name ?? p.for_name)},`), emailPara(intro), emailPara(how), emailButton(placeLink(p.token), 'Take the place'), ...depositTerms(run).map((t) => emailPara(t, true)), emailPara('If you no longer want it, the same link lets you say so.', true), emailPara(help(), true), emailPara(sign().join(', '), true)].join(''),
  );
  return (await sendMail({ to: p.email, subject: `A place has come free: ${run.name}`, text, html })).ok;
}

/** "Your place has been cancelled": sent when the office cancels a booked place. */
export async function sendPlaceCancelledEmail(p: Place, daysBefore: number): Promise<boolean> {
  const run = runByKey(p.course);
  if (!mailReady() || !p.email || !run) return false;
  const intro = `${p.for_name === p.buyer_name || !p.buyer_name ? 'Your place' : `${p.for_name}'s place`} on ${run.name}, ${run.label}, has been cancelled.`;
  const refund =
    p.order_id === null
      ? ''
      : daysBefore >= DEPOSIT_KEPT_DAYS
        ? `It was cancelled ${daysBefore} days before the course starts, so the ${money(run.depositPence)} deposit will be refunded by the office to the card it was paid with.`
        : `The course starts in fewer than ${DEPOSIT_KEPT_DAYS} days, so under the booking terms the ${money(run.depositPence)} deposit is not refunded.`;
  const text = [`Dear ${first(p.buyer_name ?? p.for_name)},`, '', intro, ...(refund ? ['', refund] : []), '', `If this is not what you expected, email ${club.email}.`, '', help(), '', ...sign()].join('\n');
  const html = emailShell([emailPara(`Dear ${first(p.buyer_name ?? p.for_name)},`), emailPara(intro), ...(refund ? [emailPara(refund)] : []), emailPara(`If this is not what you expected, email ${club.email}.`, true), emailPara(help(), true), emailPara(sign().join(', '), true)].join(''));
  return (await sendMail({ to: p.email, subject: `Your place on ${run.name} has been cancelled`, text, html })).ok;
}
