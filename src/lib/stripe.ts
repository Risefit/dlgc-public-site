import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * TAKING PAYMENT — the one place that talks to Stripe.
 *
 * HOW A PAYMENT WORKS. The site never sees a card. It asks Stripe for a
 * payment page for one order ("Checkout"), sends the customer there, and
 * Stripe shows them card, Apple Pay and Google Pay — whatever their phone
 * offers. When they have paid, Stripe tells the site by two routes: a signed
 * message to /api/stripe, and the customer arriving back on /thanks.
 * Either way the site then ASKS STRIPE whether that payment really happened,
 * for how much and for which order, before it books anything. Nothing a
 * browser says about having paid is ever believed.
 *
 * SETTINGS (in Vercel, never in this repository):
 *   STRIPE_SECRET_KEY       the club's Stripe secret key (sk_live_… or sk_test_…)
 *   STRIPE_WEBHOOK_SECRET   the signing secret of the webhook that points at
 *                           /api/stripe (whsec_…)
 *
 * UNTIL THE KEY EXISTS the site runs in TEST MODE: the "pay" step is a page
 * that says in plain words that no money is taken, and everything bought on
 * it is marked as a test. See src/app/(site)/pay.
 *
 * No Stripe library is used: two small web requests do the job, and it keeps
 * a payment library out of the site's dependencies.
 */

const API = 'https://api.stripe.com/v1';
const key = () => (process.env.STRIPE_SECRET_KEY || '').trim();
export const stripeReady = () => key().length > 0;
/** true for a test key: real pages, pretend money. */
export const stripeTestKey = () => key().startsWith('sk_test_');

export type CheckoutSession = {
  id: string;
  url: string | null;
  payment_status: 'paid' | 'unpaid' | 'no_payment_required';
  status: 'open' | 'complete' | 'expired';
  amount_total: number | null;
  currency: string | null;
  client_reference_id: string | null;
};

async function call(method: 'GET' | 'POST', path: string, form?: Record<string, string>): Promise<CheckoutSession> {
  if (typeof window !== 'undefined') throw new Error('Stripe must never be called from the browser');
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${key()}`, ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: form ? new URLSearchParams(form).toString() : undefined,
    cache: 'no-store',
  });
  const body = (await res.json().catch(() => ({}))) as CheckoutSession & { error?: { type?: string; code?: string } };
  if (!res.ok) {
    // The reason only — never a name, an address or the key.
    console.error(`[site] stripe ${method} ${path.split('/')[1]}: HTTP ${res.status} ${body.error?.type ?? ''} ${body.error?.code ?? ''}`.trim());
    throw new Error('stripe-refused');
  }
  return body;
}

/** Ask Stripe for a payment page for one order. */
export function createCheckout(o: {
  orderId: string;
  ref: string;
  name: string;
  description: string;
  unitPence: number;
  quantity: number;
  email: string;
  successUrl: string;
  cancelUrl: string;
  minutes: number;
}) {
  return call('POST', '/checkout/sessions', {
    mode: 'payment',
    client_reference_id: o.orderId,
    customer_email: o.email,
    'line_items[0][quantity]': String(o.quantity),
    'line_items[0][price_data][currency]': 'gbp',
    'line_items[0][price_data][unit_amount]': String(o.unitPence),
    'line_items[0][price_data][product_data][name]': o.name,
    'line_items[0][price_data][product_data][description]': o.description,
    'metadata[order]': o.orderId,
    'metadata[ref]': o.ref,
    'payment_intent_data[description]': `${o.name} ${o.ref}`,
    // Stripe emails its own receipt for the payment to the buyer (live payments only).
    'payment_intent_data[receipt_email]': o.email,
    // {CHECKOUT_SESSION_ID} is filled in by Stripe itself.
    success_url: o.successUrl,
    cancel_url: o.cancelUrl,
    expires_at: String(Math.floor(Date.now() / 1000) + Math.max(30, o.minutes) * 60),
  });
}

export const getCheckout = (id: string) => call('GET', `/checkout/sessions/${encodeURIComponent(id)}`);

/**
 * Is this message really from Stripe? Stripe signs each one with the webhook's
 * secret; a message without a good, recent signature is thrown away. Returns
 * the session id it is about, or null.
 */
export function readWebhook(raw: string, signature: string | null, now = Date.now()): { type: string; sessionId: string } | null {
  const secret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!secret || !signature) return null;
  const parts = Object.fromEntries(signature.split(',').map((p) => p.split('=') as [string, string]).filter((p) => p.length === 2));
  const t = Number(parts.t);
  const given = signature.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
  if (!Number.isFinite(t) || given.length === 0 || Math.abs(now / 1000 - t) > 300) return null;
  const want = Buffer.from(createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex'));
  const good = given.some((g) => {
    const got = Buffer.from(g);
    return got.length === want.length && timingSafeEqual(got, want);
  });
  if (!good) return null;
  try {
    const event = JSON.parse(raw) as { type?: string; data?: { object?: { id?: string } } };
    const id = event.data?.object?.id;
    return typeof event.type === 'string' && typeof id === 'string' ? { type: event.type, sessionId: id } : null;
  } catch {
    return null;
  }
}
