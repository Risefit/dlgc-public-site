import { NextResponse } from 'next/server';
import { adminClient, logSupabaseProblem } from '@/lib/supabase/admin';
import { readWebhook } from '@/lib/stripe';
import { confirmFromStripe, releaseOrder } from '@/lib/fly-orders';

/**
 * STRIPE TELLS THE SITE ABOUT A PAYMENT — the "webhook".
 *
 * Stripe calls this address when a payment page is completed or runs out of
 * time. Anybody on the internet can call it too, so:
 *   - the message must carry Stripe's signature, made with a secret only
 *     Stripe and the server know (STRIPE_WEBHOOK_SECRET). Without a good one
 *     the message is refused;
 *   - even a signed message is treated only as "go and look": the site then
 *     asks Stripe itself whether that payment was made, for how much and for
 *     which order (confirmFromStripe), and books nothing on the message's own
 *     say-so.
 *
 * In Stripe: Developers → Webhooks → add this address, and choose the events
 * checkout.session.completed, checkout.session.async_payment_succeeded and
 * checkout.session.expired.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const raw = await request.text();
  const event = readWebhook(raw, request.headers.get('stripe-signature'));
  if (!event) return NextResponse.json({ ok: false }, { status: 400 });

  const admin = adminClient();
  if (!admin) return NextResponse.json({ ok: false }, { status: 503 });
  try {
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      await confirmFromStripe(admin, event.sessionId);
    } else if (event.type === 'checkout.session.expired') {
      await releaseOrder(admin, event.sessionId);
    }
  } catch (e) {
    // Say so, so Stripe tries again later; the customer's own return to the
    // site makes the same check in the meantime.
    logSupabaseProblem('flight sales webhook', { message: e instanceof Error ? e.message : undefined });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
