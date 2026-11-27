import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import TestPay from '@/components/fly/TestPay';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import { getOrder } from '@/lib/fly';
import { pounds, productById } from '@/content/fly';
import { stripeReady } from '@/lib/stripe';

export const metadata = { title: 'Test payment', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/**
 * THE TEST PAYMENT PAGE — stands in for Stripe until the club has an account.
 *
 * It exists so the whole journey can be walked through and shown to the
 * committee before any money can move. It says plainly that nothing is
 * charged, and what is bought here is marked as a test everywhere it shows.
 * THE MOMENT STRIPE_SECRET_KEY IS SET THIS PAGE STOPS EXISTING (it answers
 * "not found"), and the button behind it refuses too.
 */
export default async function TestPayPage({ params }: { params: Promise<{ id: string }> }) {
  if (stripeReady()) notFound();
  const { id } = await params;
  const admin = adminClient();
  if (!admin) notFound();
  const order = await getOrder(admin, id).catch(() => null);
  if (!order) notFound();
  if (order.status === 'paid') redirect(`/thanks?order=${order.id}`);
  const product = productById(order.product);
  return (
    <>
      <FlyHead eyebrow="Test mode" title={<>Test <em>payment</em></>} lead="This stands in for the card page until the club’s payment account is set up." />
      <FlyBody>
        <div className="card-panel max-w-xl border-l-4 border-warn p-6">
          <p className="font-semibold text-warn">No money will be taken, and no real flight is booked.</p>
          {order.status !== 'pending' ? (
            <p className="mt-3 text-ink">
              This order’s time ran out.{' '}
              <Link href="/book" className="link">
                Start again
              </Link>
            </p>
          ) : (
            <>
              <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1">
                <dt className="text-inkMuted">Order</dt>
                <dd className="font-mono font-semibold text-navy">{order.ref}</dd>
                <dt className="text-inkMuted">For</dt>
                <dd className="font-semibold text-navy">
                  {product?.name ?? 'Flight'}
                  {order.kind === 'gift' ? ' gift voucher' : ''}
                  {order.quantity > 1 ? ` × ${order.quantity}` : ''}
                </dd>
                <dt className="text-inkMuted">Total</dt>
                <dd className="text-2xl font-semibold text-navy">{pounds(order.amount_pence)}</dd>
              </dl>
              <p className="mt-4 text-sm text-inkMuted">On the real page this is where a card, Apple Pay or Google Pay is used.</p>
              <div className="mt-5">
                <TestPay orderId={order.id} amount={pounds(order.amount_pence)} />
              </div>
            </>
          )}
        </div>
      </FlyBody>
    </>
  );
}
