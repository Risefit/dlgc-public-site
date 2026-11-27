import Link from 'next/link';
import { notFound } from 'next/navigation';
import PrintButton from '@/components/fly/PrintButton';
import { FlyBody } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import { canChange, getOrder, getSlot, getVoucher, longDay, sessionLabel, todayAtClub } from '@/lib/fly';
import { flyAddress } from '@/lib/fly-orders';
import { CHANGE_UNTIL_DAYS, club, included, productById, theDay } from '@/content/fly';

export const metadata = { title: 'Your flight', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export const dynamic = 'force-dynamic';

/**
 * ONE VOUCHER — /v/<code>. The page a buyer prints or forwards, and the
 * page a flyer comes back to.
 *
 *   no date yet   the gift voucher, laid out to print, with "Choose your date"
 *   booked        the booking: when, who, how to find us, change the date
 *   flown         thank you, and how to carry on flying
 *
 * The code in the address is the key. It is long and random; a wrong one gets
 * "page not found" and nothing else. The page asks browsers not to pass its
 * address on to other sites, and search engines not to list it.
 */
export default async function VoucherPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ booked?: string }> }) {
  const { code } = await params;
  const { booked: justBooked } = await searchParams;
  const admin = adminClient();
  if (!admin) notFound();
  const v = await getVoucher(admin, code).catch(() => null);
  if (!v || v.status === 'void' || v.status === 'held') notFound();
  const slot = await getSlot(admin, v.slot_id);
  const order = v.order_id ? await getOrder(admin, v.order_id).catch(() => null) : null;
  const product = productById(v.product);
  const expired = v.valid_until < todayAtClub();
  const tel = club.office.tel;

  // ── Flown ──────────────────────────────────────────────────────────────
  if (v.status === 'flown') {
    return (
      <FlyBody>
        <div className="card-panel p-6 sm:p-8">
          <h1 className="display text-4xl">
            Thank you for <em>flying with us</em>
          </h1>
          <p className="mt-3 max-w-prose2 text-lg text-ink">
            We hope it was everything you wanted. If you would like to do it again, and learn to fly the glider yourself,
            the club trains new pilots all year round.
          </p>
          <p className="mt-5 flex flex-wrap gap-3">
            <Link href="/membership" className="pill-solid">
              Learning to fly with us
            </Link>
            <Link href="/gift" className="pill-line">
              Give a flight to somebody else
            </Link>
          </p>
        </div>
      </FlyBody>
    );
  }

  // ── Booked ─────────────────────────────────────────────────────────────
  if (v.status === 'booked' && slot) {
    const next = new Date(`${slot.day}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const stamp = (d: string) => d.replace(/-/g, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//DLGC//Flight//EN',
      'BEGIN:VEVENT',
      `UID:${v.code}@dlgc`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${stamp(slot.day)}`,
      `DTEND;VALUE=DATE:${stamp(next.toISOString().slice(0, 10))}`,
      `SUMMARY:Glider flight at Camphill (${sessionLabel(slot.session).toLowerCase()})`,
      `LOCATION:${club.name}\\, ${club.place.replace(/,/g, '\\,')}`,
      `DESCRIPTION:Office ${tel}. If the weather stops us flying you choose another date online.`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const movable = canChange(v, slot);
    return (
      <FlyBody>
        {justBooked && (
          <p role="status" className="card mb-6 border-l-4 border-good px-5 py-4 text-ink">
            <strong>That is booked.</strong> Keep this page: bookmark it, or use the email we have sent you.
          </p>
        )}
        {v.demo && (
          <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink no-print">
            <strong>Test booking.</strong> No money was taken and this is not a real booking.
          </p>
        )}
        <div className="card-panel overflow-hidden">
          <div className="ground-dark px-6 py-7 sm:px-8">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/80">{product?.name ?? 'Glider flight'}</p>
            <h1 className="display mt-2 text-4xl text-white sm:text-5xl">
              {longDay(slot.day).replace(/ \d{4}$/, '')}
              <em className="block text-windsock">{sessionLabel(slot.session)}</em>
            </h1>
          </div>
          <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
            <dl className="space-y-3">
              <div>
                <dt className="text-sm text-inkMuted">Flying</dt>
                <dd className="text-lg font-semibold text-navy">{v.for_name || 'To be confirmed'}</dd>
              </div>
              <div>
                <dt className="text-sm text-inkMuted">Where</dt>
                <dd className="text-ink">{club.name}</dd>
                <dd className="text-ink">{club.place}</dd>
              </div>
              <div>
                <dt className="text-sm text-inkMuted">Reference</dt>
                <dd className="font-mono text-sm text-ink">{v.code}</dd>
              </div>
            </dl>
            <div className="space-y-3 no-print">
              <a href={club.mapUrl} target="_blank" rel="noopener noreferrer" className="pill-solid w-full justify-center">
                Directions<span className="sr-only"> (opens Google Maps in a new tab)</span>
              </a>
              <a href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`} download="glider-flight.ics" className="pill-line w-full justify-center">
                Add to my calendar
              </a>
              {movable ? (
                <Link href={`/redeem?code=${v.code}`} className="pill-line w-full justify-center">
                  Change my date
                </Link>
              ) : (
                <p className="text-sm text-inkMuted">
                  Dates can be changed online until {CHANGE_UNTIL_DAYS} days before. To change now, ring {tel}.
                </p>
              )}
            </div>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="display text-3xl">
            On <em>the day</em>
          </h2>
          <p className="mt-2 text-inkMuted">We confirm your arrival time by email. Bring anybody who would like to watch.</p>
          <ol className="mt-5 space-y-4">
            {theDay.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3">
                <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-navy text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <p className="text-ink">
                  <strong className="text-navy">{s.title}.</strong> {s.text}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-card border-l-4 border-good bg-goodTint px-4 py-3 text-ink">
            If the weather stops us flying, we will be in touch and you choose another date online, free.
          </p>
          <p className="mt-4 text-sm text-inkMuted">
            Office {tel} ({club.office.hours}) · {club.email}
          </p>
        </section>
      </FlyBody>
    );
  }

  // ── No date yet: the voucher, to print or forward ──────────────────────
  return (
    <FlyBody>
      {v.demo && (
        <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink no-print">
          <strong>Test voucher.</strong> No money was taken and it cannot be flown.
        </p>
      )}
      {v.rebook && (
        <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink no-print">
          We had to cancel your flight. We are sorry. Choose a new date whenever you are ready; it costs nothing.
        </p>
      )}
      <article className="card-panel overflow-hidden print:shadow-none">
        <div className="ground-dark px-6 py-9 text-center sm:px-10 sm:py-12">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/80">{club.name}</p>
          <h1 className="display mx-auto mt-3 max-w-xl text-4xl text-white sm:text-5xl">
            A glider flight over the <em className="text-windsock">Peak District</em>
          </h1>
          {v.for_name && <p className="mt-4 text-xl text-white">For {v.for_name}</p>}
        </div>
        <div className="px-6 py-7 sm:px-10 sm:py-9">
          {order?.gift_message && (
            <blockquote className="mb-6 whitespace-pre-line border-l-4 border-skyLine pl-4 text-lg italic text-ink">{order.gift_message}</blockquote>
          )}
          <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div>
              <p className="font-semibold text-navy">{product?.name ?? 'Glider Flight Experience'}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-ink">
                {included.slice(0, 3).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-card bg-sunken px-5 py-4 text-center">
              <p className="text-sm text-inkMuted">Voucher code</p>
              <p className="mt-1 font-mono text-xl font-semibold tracking-wider text-navy">{v.code}</p>
              <p className="mt-1 text-sm text-inkMuted">
                {expired ? 'Ran out on' : 'Valid until'} {longDay(v.valid_until)}
              </p>
            </div>
          </div>
          <p className="mt-6 text-ink">
            <strong className="text-navy">To choose your date:</strong> go to{' '}
            <span className="break-all font-mono text-[0.95em]">{`${flyAddress().replace(/^https?:\/\//, '')}/redeem`}</span> and type in the
            code, or ring the office on {tel}. Flights run from March until October.
          </p>
          <p className="mt-2 text-sm text-inkMuted">
            Flyers must be 1.52–1.88 m tall and 45–95 kg dressed for flying, and reasonably agile.
          </p>
        </div>
      </article>

      <div className="mt-6 flex flex-wrap gap-3 no-print">
        {!expired && (
          <Link href={`/redeem?code=${v.code}`} className="pill-solid">
            Choose my date
          </Link>
        )}
        <PrintButton className="pill-line">Print this voucher</PrintButton>
      </div>
      <p className="mt-4 max-w-prose2 text-sm text-inkMuted no-print">
        Giving it as a present? Print this page, or send them the address of this page. Whoever has the code can choose the
        date, so treat it like the ticket it is.
      </p>
    </FlyBody>
  );
}
