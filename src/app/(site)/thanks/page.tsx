import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import PrintButton from '@/components/fly/PrintButton';
import { getOrder, getSlot, longDay, sessionLabel, vouchersOf, type Order, type Slot, type Voucher } from '@/lib/fly';
import { confirmFromStripe, receiptRows } from '@/lib/fly-orders';
import { placesOf } from '@/lib/courses';
import { depositTerms, money, runByKey } from '@/content/courses';
import { club, productById, theDay } from '@/content/fly';
import { mailReady } from '@/lib/mail';
import { stripeTestKey } from '@/lib/stripe';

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
 * This page is also the receipt: it shows what was paid, when and for what,
 * and every link the confirmation email carries, and it prints cleanly.
 */

/** The receipt, as a card. The same rows go in the confirmation email. */
function Receipt({ order }: { order: Order }) {
  return (
    <section aria-labelledby="receipt-h" className="card mt-8 p-5 sm:p-6" id="receipt">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="receipt-h" className="text-2xl">
          Receipt
        </h2>
        <PrintButton className="tap no-print rounded-lg border-2 border-skyLine px-4 font-semibold text-navy hover:border-sky">Print this receipt</PrintButton>
      </div>
      <dl className="mt-3 divide-y divide-skyLine border-y border-skyLine">
        {receiptRows(order).map(([k, v]) => (
          <div key={k} className="grid gap-x-5 gap-y-0.5 py-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <dt className="text-inkMuted">{k}</dt>
            <dd className={`break-words text-ink ${k === 'Amount paid' ? 'font-semibold' : ''}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-inkMuted">
        {order.emailed || mailReady()
          ? `A copy of this, with your confirmation, has been emailed to ${order.buyer_email}.`
          : 'Keep this page: print it, save it or bookmark it. It is your receipt and your confirmation.'}
        {!order.demo && !stripeTestKey() && ' The payment was taken by Stripe, which emails its own receipt for it as well.'}
      </p>
    </section>
  );
}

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
  if (paid && order.kind === 'course') return <CourseThanks order={order} />;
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
                  <Link href={order.kind === 'gift' ? '/gift' : order.kind === 'course' ? `/courses/${runByKey(order.course)?.course ?? ''}/book` : '/book'} className="pill-solid">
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

        <Receipt order={order} />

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

/** A course deposit has been paid: who is booked, what is still to pay, and the receipt. */
async function CourseThanks({ order }: { order: Order }) {
  const admin = adminClient();
  if (!admin) notFound();
  const run = runByKey(order.course);
  const places = (await placesOf(admin, order.id)).filter((p) => p.status === 'booked' || p.status === 'waiting');
  const booked = places.filter((p) => p.status === 'booked');
  const first = order.buyer_name.split(' ')[0];
  const allIn = booked.length > 0 && booked.length === places.length;
  return (
    <>
      <FlyHead
        eyebrow={`Order ${order.ref}${order.demo ? ' · test' : ''}`}
        title={
          allIn ? (
            <>
              {first}, your {booked.length === 1 ? 'place is' : 'places are'} <em>booked</em>
            </>
          ) : (
            <>
              Your deposit <em>has arrived</em>
            </>
          )
        }
        lead={run ? `${run.name}, ${run.label}.` : undefined}
      />
      <FlyBody>
        {order.demo && (
          <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
            <strong>This was a test.</strong> No money was taken and this is not a real booking.
          </p>
        )}
        {!allIn && (
          <p role="alert" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
            The course filled while you were paying, so {booked.length === 0 ? 'your place could not be kept' : 'not every place could be kept'}. The office has been told and will find you a place or refund you in full. You do not
            need to do anything.
          </p>
        )}
        <ul className="space-y-4">
          {places.map((p) => (
            <li key={p.id} className="card-panel grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6" data-place={p.status}>
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate2">{run?.name ?? 'Gliding course'}</p>
                <p className="mt-1 text-2xl font-semibold text-navy">
                  {p.for_name}
                  <span className="block text-lg font-normal text-ink">{p.status === 'booked' ? run?.label : 'Deposit paid: the office will be in touch'}</span>
                </p>
              </div>
              <Link href={`/courses/place/${p.token}`} className="pill-solid no-print justify-center">
                Open {places.length === 1 ? 'my' : 'this'} place
              </Link>
            </li>
          ))}
        </ul>

        {run && booked.length > 0 && (
          <section className="mt-8" aria-labelledby="next-h">
            <h2 id="next-h" className="text-2xl">
              Still to pay
            </h2>
            <p className="mt-2 text-ink">
              <strong>{money((run.pricePence - run.depositPence) * booked.length)}</strong>
              {booked.length > 1 ? ` (${money(run.pricePence - run.depositPence)} each)` : ''}: the balance of the course price of {money(run.pricePence)} per person.
            </p>
            <ul className="mt-2 max-w-prose2 list-disc space-y-1 pl-6 text-ink marker:text-sky">
              {depositTerms(run)
                .slice(1)
                .map((t) => (
                  <li key={t}>{t}</li>
                ))}
            </ul>
          </section>
        )}

        <Receipt order={order} />

        <p className="mt-8 text-sm text-inkMuted">
          To cancel a place, or with any question, email {club.email} or ring {club.office.tel} ({club.office.hours}). Quote {order.ref}.
        </p>
        {run && (
          <p className="no-print mt-4">
            <Link href={`/courses/${run.course}`} className="tap link font-semibold">
              About {run.name}
            </Link>
          </p>
        )}
      </FlyBody>
    </>
  );
}
