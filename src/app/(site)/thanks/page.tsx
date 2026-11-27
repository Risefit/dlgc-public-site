import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import { getOrder, getSlot, longDay, sessionLabel, vouchersOf, type Slot, type Voucher } from '@/lib/fly';
import { confirmFromStripe } from '@/lib/fly-orders';
import { club, pounds, productById, theDay } from '@/content/fly';
import { mailReady } from '@/lib/mail';

export const metadata = { title: 'Thank you', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export const dynamic = 'force-dynamic';

/**
 * THANK YOU — where a buyer lands after paying.
 *
 * Arriving here proves nothing: anybody can type this address. So if the
 * order is still waiting, the page ASKS STRIPE whether it was paid (the same
 * check the webhook makes) and only then shows a booking or a voucher. The
 * order's own long random id is what lets somebody see it.
 *
 * This page is also the receipt when the club's email is not set up: it shows
 * every link the confirmation email would carry.
 */
export default async function ThanksPage({ searchParams }: { searchParams: Promise<{ order?: string; session_id?: string }> }) {
  const { order: id, session_id } = await searchParams;
  const admin = adminClient();
  if (!admin) notFound();
  let order = await getOrder(admin, id).catch(() => null);
  if (!order) notFound();

  if (order.status === 'pending') {
    const session = session_id ?? order.stripe_session;
    if (session) {
      try {
        order = (await confirmFromStripe(admin, session)) ?? order;
      } catch {
        // Stripe could not be asked just now; the page says "being confirmed".
      }
    }
  }

  const paid = order.status === 'paid';
  const vouchers: (Voucher & { slot: Slot | null })[] = [];
  if (paid) {
    for (const v of (await vouchersOf(admin, order.id)).filter((x) => x.status !== 'void')) vouchers.push({ ...v, slot: await getSlot(admin, v.slot_id) });
  }
  const dated = vouchers.some((v) => v.slot);
  const product = productById(order.product);
  const first = order.buyer_name.split(' ')[0];

  if (!paid) {
    return (
      <>
        <FlyHead eyebrow={`Order ${order.ref}`} title={<>Just <em>a moment</em></>} />
        <FlyBody>
          <div className="card max-w-xl border-l-4 border-warn p-6">
            {order.status === 'pending' ? (
              <>
                <p className="text-lg font-semibold text-navy">Your payment is being confirmed.</p>
                <p className="mt-2 text-ink">This usually takes a few seconds. If you have paid, you do not need to pay again.</p>
                <p className="mt-4">
                  <Link href={`/thanks?order=${order.id}`} className="pill-solid">
                    Check again
                  </Link>
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-semibold text-navy">This order was not completed, and nothing was charged.</p>
                <p className="mt-4">
                  <Link href={order.kind === 'gift' ? '/gift' : '/book'} className="pill-solid">
                    Start again
                  </Link>
                </p>
              </>
            )}
            <p className="mt-4 text-sm text-inkMuted">
              Worried? Ring the office on {club.office.tel} and quote {order.ref}.
            </p>
          </div>
        </FlyBody>
      </>
    );
  }

  return (
    <>
      <FlyHead
        eyebrow={`Order ${order.ref}${order.demo ? ' · test' : ''}`}
        title={
          dated ? (
            <>
              {first}, you are <em>going flying</em>
            </>
          ) : (
            <>
              Your voucher <em>is ready</em>
            </>
          )
        }
        lead={
          dated
            ? 'Your place is booked. Everything you need is below.'
            : 'Print it or forward the link. Whoever holds it chooses the date, any time in the next twelve months.'
        }
      />
      <FlyBody>
        {order.demo && (
          <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
            <strong>This was a test.</strong> No money was taken and this is not a real booking.
          </p>
        )}
        <ul className="space-y-4">
          {vouchers.map((v) => (
            <li key={v.code} className="card-panel grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate2">{product?.name ?? 'Flight'}</p>
                {v.slot ? (
                  <p className="mt-1 text-2xl font-semibold text-navy">
                    {longDay(v.slot.day)}
                    <span className="block text-lg font-normal text-ink">
                      {sessionLabel(v.slot.session)}
                      {v.for_name ? ` · ${v.for_name}` : ''}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-2xl font-semibold text-navy">Gift voucher · date to be chosen</p>
                )}
                <p className="mt-1 font-mono text-sm text-slate2">{v.code}</p>
              </div>
              <Link href={`/v/${v.code}`} className="pill-solid justify-center">
                {v.slot ? 'Open my booking' : 'Open and print the voucher'}
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-6 text-ink">
          Paid: <strong>{pounds(order.amount_pence)}</strong>.{' '}
          {order.emailed || mailReady()
            ? `A copy of this is on its way to ${order.buyer_email}.`
            : 'Keep this page: save it or bookmark it. It is your receipt, and the links above are how you open your booking.'}
        </p>

        {dated && (
          <section className="mt-10">
            <h2 className="display text-3xl">
              What to <em>look forward to</em>
            </h2>
            <ol className="mt-5 grid gap-4 sm:grid-cols-2">
              {theDay.slice(2, 4).map((s) => (
                <li key={s.title} className="card p-5">
                  <p className="font-semibold text-navy">{s.title}</p>
                  <p className="mt-1 text-ink">{s.text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-inkMuted">
              If the weather stops us flying, we will be in touch and you choose another date online, free. Plans changed? You
              can move your date from the booking page.
            </p>
          </section>
        )}
        <p className="mt-8 text-sm text-inkMuted">
          Questions: {club.office.tel} ({club.office.hours}) or {club.email}. Quote {order.ref}.
        </p>
      </FlyBody>
    </>
  );
}
