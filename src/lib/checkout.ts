import type { SupabaseClient } from '@supabase/supabase-js';
import { HOLD_MINUTES } from '@/content/fly';
import { createCheckout, stripeReady } from '@/lib/stripe';
import { siteAddress } from '@/lib/mail';

/**
 * THE STEPS EVERY PURCHASE SHARES — checking who is buying, and sending them
 * off to pay. Used by the actions for flights (src/app/(site)/actions.ts) and
 * for courses (src/app/(site)/course-actions.ts).
 *
 * Server only, and deliberately NOT a "use server" file: nothing here can be
 * called from a browser. The actions call it after they have checked what a
 * visitor sent and worked out the price for themselves.
 */

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE = /^(?=(?:.*\d){6,})[0-9+()\-. ]+$/;
/** One line of text, tidied, at most `max` long (one over, so "too long" can be told from "fits"). */
export const line = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max + 1) : '');

export const CLOSED = 'Online booking is not open at the moment. Please try again a little later.';
export const TRY_AGAIN = 'That did not go through. Nothing has been charged. Please try again.';

export type Buyer = { name: string; email: string; phone: string | null };
export function checkBuyer(raw: Record<string, unknown>): { ok: true; buyer: Buyer } | { ok: false; message: string } {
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

/** Not more than a handful of unfinished purchases from one address in half an hour. */
export async function notTooMany(admin: SupabaseClient, email: string) {
  const since = new Date(Date.now() - 30 * 60_000).toISOString();
  const { count } = await admin.from('fly_orders').select('id', { count: 'exact', head: true }).eq('buyer_email', email).eq('status', 'pending').gte('created_at', since);
  return (count ?? 0) < 6;
}

/**
 * Send the buyer off to pay: Stripe's page, or the stand-in page while there
 * is no Stripe account. `back` is the page of this site to return them to if
 * they give up before paying. The amount comes from the caller, which worked
 * it out from the site's own content.
 */
export async function toPayment(admin: SupabaseClient, order: { id: string; ref: string }, p: { name: string; unit: number; quantity: number; email: string; description: string; back: string }): Promise<string> {
  if (!stripeReady()) return `/pay/${order.id}`;
  const at = siteAddress();
  const session = await createCheckout({
    orderId: order.id,
    ref: order.ref,
    name: p.name,
    description: p.description,
    unitPence: p.unit,
    quantity: p.quantity,
    email: p.email,
    // {CHECKOUT_SESSION_ID} is filled in by Stripe itself.
    successUrl: `${at}/thanks?order=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${at}${p.back}`,
    minutes: HOLD_MINUTES,
  });
  if (!session.url) throw new Error('stripe-refused');
  const { error } = await admin.from('fly_orders').update({ stripe_session: session.id }).eq('id', order.id);
  if (error) throw new Error(error.message);
  return session.url;
}
