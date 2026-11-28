import Link from 'next/link';
import { notFound } from 'next/navigation';
import PlaceActions from '@/components/fly/PlaceActions';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import { courseStates, placeByToken, waitingPosition } from '@/lib/courses';
import { getOrder } from '@/lib/fly';
import { OFFER_DAYS, depositTerms, money, runByKey } from '@/content/courses';
import { club } from '@/content/fly';
import { stripeReady, stripeTestKey } from '@/lib/stripe';

export const metadata = { title: 'Your place on a course', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export const dynamic = 'force-dynamic';

/**
 * ONE PERSON'S PLACE ON A COURSE, or on its waiting list. The long random
 * link is the key to it: whoever has the link (it is in their email) sees
 * this one place and nothing else. Booked: the dates and what is still to
 * pay. Waiting: where they stand, and a way off the list. Offered a place:
 * the button to pay the deposit, and the day the offer runs out.
 */
export default async function PlacePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ joined?: string; stopped?: string }> }) {
  const { token } = await params;
  const { joined, stopped } = await searchParams;
  const admin = adminClient();
  if (!admin) notFound();
  // Lets go of anything whose time has run out before this place is read.
  await courseStates(admin).catch(() => undefined);
  const p = await placeByToken(admin, token).catch(() => null);
  const run = p ? runByKey(p.course) : undefined;
  if (!p || !run || p.status === 'held') notFound();

  const position = await waitingPosition(admin, p).catch(() => 0);
  const order = p.status === 'booked' ? await getOrder(admin, p.order_id).catch(() => null) : null;
  const test = !stripeReady() || stripeTestKey();
  const until = p.held_until ? new Date(p.held_until).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' }) : '';
  const others = Number(joined) > 1 ? Number(joined) - 1 : 0;

  const title =
    p.status === 'booked' ? (
      <>
        {p.for_name}: <em>place booked</em>
      </>
    ) : p.status === 'offered' ? (
      <>
        A place <em>has come free</em>
      </>
    ) : p.status === 'waiting' ? (
      <>
        On the <em>waiting list</em>
      </>
    ) : (
      <>
        This place is <em>no longer held</em>
      </>
    );

  return (
    <>
      <FlyHead eyebrow={run.name} title={title} lead={run.label} />
      <FlyBody>
        {stopped && (
          <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
            You came back before paying, so nothing has been charged. The place is still kept for you.
          </p>
        )}
        <div className="card-panel max-w-2xl p-5 sm:p-6" data-place={p.status}>
          {p.status === 'booked' && (
            <>
              <p className="text-xl font-semibold text-navy">{p.for_name} has a place on this course.</p>
              <dl className="mt-3 divide-y divide-skyLine border-y border-skyLine">
                <div className="grid gap-x-5 py-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="text-inkMuted">Course</dt>
                  <dd className="text-ink">{run.name}</dd>
                </div>
                <div className="grid gap-x-5 py-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="text-inkMuted">Dates</dt>
                  <dd className="text-ink">{run.label}</dd>
                </div>
                {order && (
                  <div className="grid gap-x-5 py-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
                    <dt className="text-inkMuted">Deposit paid</dt>
                    <dd className="text-ink">
                      {money(run.depositPence)}
                      {p.demo ? ' (TEST: no money was taken)' : ''} · reference {order.ref}
                    </dd>
                  </div>
                )}
                <div className="grid gap-x-5 py-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="text-inkMuted">Still to pay</dt>
                  <dd className="text-ink">{order ? `${money(run.pricePence - run.depositPence)}, the balance, paid to the club separately` : 'The office will tell you'}</dd>
                </div>
              </dl>
              {order && (
                <p className="mt-4">
                  <Link href={`/thanks?order=${order.id}`} className="tap link font-semibold">
                    Open the receipt
                  </Link>
                </p>
              )}
              <p className="mt-3 text-inkMuted">{depositTerms(run)[1]}</p>
            </>
          )}

          {p.status === 'waiting' && (
            <>
              {joined && (
                <p role="status" className="mb-4 rounded-card border-l-4 border-good bg-goodTint px-4 py-3 text-ink">
                  <strong>You are on the list.</strong> Nothing has been charged.{others > 0 ? ` The other ${others === 1 ? 'name has its' : `${others} names have their`} own link in the email we have sent you.` : ''}
                </p>
              )}
              <p className="text-xl font-semibold text-navy">
                {p.for_name} is number {position || 1} on the waiting list.
              </p>
              <p className="mt-2 text-ink">
                If a place comes free, we email {p.email ?? 'you'} a link to take it by paying the {money(run.depositPence)} deposit. The place is kept for {OFFER_DAYS} days; after that it is offered to the next person.
              </p>
              <p className="mt-2 text-inkMuted">Keep this page’s address, or the email we sent: it is how you see where you stand.</p>
              <div className="mt-5">
                <PlaceActions token={p.token} offered={false} payLabel="" />
              </div>
            </>
          )}

          {p.status === 'offered' && (
            <>
              <p className="text-xl font-semibold text-navy">There is a place for {p.for_name}.</p>
              <p className="mt-2 text-ink">
                To take it, pay the {money(run.depositPence)} deposit by the end of <strong>{until}</strong>. After that the place is offered to the next person on the list.
              </p>
              <ul className="mt-3 max-w-prose2 list-disc space-y-1 pl-6 text-ink marker:text-sky">
                {depositTerms(run).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <div className="mt-5">
                <PlaceActions token={p.token} offered payLabel={test ? `Continue to test payment of ${money(run.depositPence)}` : `Pay the ${money(run.depositPence)} deposit`} />
              </div>
              {test && <p className="mt-3 text-sm text-inkMuted">Payments are in test mode: no money is taken.</p>}
            </>
          )}

          {p.status === 'cancelled' && (
            <>
              <p className="text-xl font-semibold text-navy">{p.booked_at ? `${p.for_name}’s place has been cancelled.` : `${p.for_name} is not on this course or its waiting list.`}</p>
              <p className="mt-2 text-ink">
                {p.booked_at ? `If this is not what you expected, email ${club.email}.` : 'An offer that is not taken up in time passes to the next person. You are welcome to book, or join the list again.'}
              </p>
              <p className="mt-4">
                <Link href={`/courses/${run.course}/book?run=${run.start}`} className="pill-solid">
                  {run.name}: book or join the list
                </Link>
              </p>
            </>
          )}
        </div>
        <p className="mt-8 text-sm text-inkMuted">
          Questions: {club.email}, or {club.office.tel} ({club.office.hours}).
        </p>
      </FlyBody>
    </>
  );
}
