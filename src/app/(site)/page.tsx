import Image from 'next/image';
import Link from 'next/link';
import { adminClient } from '@/lib/supabase/admin';
import { availability, longDay, type Availability } from '@/lib/fly';
import { PRODUCTS, club, eligibility, faq, figures, included, landmarks, pounds, reviewLinks, reviews, theDay } from '@/content/fly';
import { fileUrl, viewFromAbove, welcome } from '@/content/public-site';
import { flyAddress } from '@/lib/fly-orders';

// The places left are looked up again every five minutes; the booking page
// itself always asks afresh.
export const revalidate = 300;

/**
 * THE HOME PAGE, which is the sales page. One product, one decision.
 *
 * HOW IT IS LAID OUT, AND WHY (the research behind each choice is in the
 * project notes, "flight-sales-site"):
 *   1. The first screen says what it is, shows the price, and offers the two
 *      ways to buy. No fee is added later, so the price shown is the price.
 *   2. Then what happens on the day, step by step — most first-time visitors
 *      are a little nervous, and knowing what will happen is what settles it.
 *   3. What is included and who can fly, BEFORE anybody pays.
 *   4. The weather promise, in plain words.
 *   5. Reviews, when the club has put real ones in src/content/fly.ts.
 *   6. Questions, and how to find us.
 *   7. The club itself — the welcome from its home page, the three ways to
 *      fly, and its history — for the visitor who wants to know who we are
 *      before they buy, and for the one who came for something else.
 * The same two buttons come back after each section, and on a phone the
 * "Book" bar stays at the bottom of the screen.
 *
 * Only real numbers are shown: "3 places left" is the count in the database.
 */

const product = PRODUCTS[0];

function Buttons({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/book" className={dark ? 'pill-accent' : 'pill-solid'}>
        Book a flight
      </Link>
      <Link href="/gift" className={dark ? 'pill-ghost' : 'pill-line'}>
        Give as a gift
      </Link>
    </div>
  );
}

const Tick = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="mt-0.5 shrink-0 text-good">
    <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.8" />
    <path d="M6 10.4l2.6 2.6L14 7.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default async function FlyPage() {
  let next: Availability[] = [];
  try {
    const admin = adminClient();
    if (admin) next = (await availability(admin)).filter((a) => a.left > 0);
  } catch {
    // The calendar is not set up yet: the page still sells, and the booking
    // page says online booking is not switched on.
  }
  const nextDays = [...new Set(next.map((a) => a.day))].slice(0, 3);

  // For search engines: what is sold and for how much. The club's own facts only.
  const about = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.line,
    image: `${flyAddress()}/img/camphill-windsock-approach.jpg`,
    brand: { '@type': 'Organization', name: club.name },
    offers: {
      '@type': 'Offer',
      price: (product.pricePence / 100).toFixed(2),
      priceCurrency: 'GBP',
      url: `${flyAddress()}/book`,
      availability: 'https://schema.org/InStock',
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replace(/</g, '\\u003c') }} />
      {/* ── 1. What it is, what it costs, how to buy ───────────────────── */}
      <section className="relative isolate overflow-hidden bg-deep text-white">
        <Image
          src="/img/camphill-windsock-approach.jpg"
          alt="A glider flying past the windsock at Camphill, high on the edge of the Peak District."
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-[70%_40%]"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-deep via-deep/75 to-deep/10" />
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-12 lg:pb-24 lg:pt-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/80">Camphill · Peak District · March to October</p>
          <h1 className="display mt-3 max-w-3xl text-[2.6rem] leading-[1.05] text-white sm:text-6xl lg:text-7xl">
            Fly a glider over the <em className="!text-windsock">Peak District</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/90 lg:text-xl">
            A winch launch to a thousand feet or more, with one of our instructors beside you, from the hill-top airfield at
            Camphill. No engine. Just the view.
          </p>
          <p className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="figure text-5xl text-white">{pounds(product.pricePence)}</span>
            <span className="text-white/85">per person. Everything included, nothing added at the till.</span>
          </p>
          <div className="mt-6">
            <Buttons dark />
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90">
            {['If the weather stops us, you rebook free', 'Valid for twelve months', 'Card, Apple Pay or Google Pay'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-windsock" />
                {t}
              </li>
            ))}
          </ul>
          {nextDays.length > 0 && (
            <p className="mt-6 max-w-xl rounded-card border border-white/25 bg-white/10 px-4 py-3 text-sm text-white">
              <strong>Next dates with places:</strong> {nextDays.map((d) => longDay(d).replace(/ \d{4}$/, '')).join(' · ')}.{' '}
              <Link href="/book" className="font-semibold underline decoration-white/50 underline-offset-4">
                See the calendar
              </Link>
            </p>
          )}
        </div>
      </section>

      <section aria-label="In numbers" className="border-b border-skyLine bg-cloud">
        <dl className="mx-auto grid max-w-6xl gap-x-5 gap-y-5 px-4 py-8 sm:grid-cols-3 lg:gap-x-8">
          {figures.map((f) => (
            <div key={f.value} className="min-w-0">
              {/* A figure never wraps, so on a narrow three-column row it is set a size smaller: at full size it pushed the page sideways on a tablet. */}
              <dt className="figure text-4xl text-navy sm:text-3xl lg:text-4xl">{f.value}</dt>
              <dd className="mt-1 text-inkMuted">{f.note}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── 2. What happens on the day ─────────────────────────────────── */}
      <section id="the-day" className="scroll-mt-24 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:py-20">
          <div>
            <h2 className="display text-4xl lg:text-5xl">
              What happens <em>on the day</em>
            </h2>
            <p className="mt-3 max-w-prose2 text-lg text-inkMuted">
              You do not need to know anything about flying. Your instructor looks after you from the moment you arrive.
            </p>
            <ol className="mt-8 space-y-6">
              {theDay.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-4">
                  <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full bg-navy font-semibold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-xl">{s.title}</h3>
                    <p className="mt-1 max-w-prose2 text-ink">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-7">
              <Link href="/the-flight" className="tap link font-semibold">
                Read the whole day, step by step
              </Link>
            </p>
          </div>
          <div className="space-y-5">
            <figure className="relative aspect-[4/3] overflow-hidden rounded-card shadow-lift">
              <Image src="/img/camphill-puchacz-briefing.jpg" alt="An instructor briefing beside a two-seat glider on the grass at Camphill, under a blue sky." fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </figure>
            <figure className="relative aspect-[16/9] overflow-hidden rounded-card shadow-card">
              <Image src="/img/camphill-rainbow.jpg" alt="Gliders and the launch-point bus on the airfield at Camphill beneath a full rainbow." fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </figure>
          </div>
        </div>
      </section>

      {/* ── What you will see ──────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-deep text-white">
        <Image src={fileUrl(viewFromAbove.file)} alt={viewFromAbove.alt} fill sizes="100vw" className="-z-10 object-cover" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-deep/90 via-deep/65 to-deep/25" />
        <div className="mx-auto max-w-6xl px-4 py-14 lg:py-20">
          <h2 className="display max-w-2xl text-4xl text-white lg:text-5xl">
            The Peak District, <em className="!text-windsock">from above</em>
          </h2>
          <p className="mt-3 max-w-2xl text-lg text-white/90">
            Camphill sits on the edge of an escarpment above Bradwell, in the heart of the National Park. On a clear day you
            can pick out:
          </p>
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {landmarks.map((l) => (
              <li key={l} className="rounded-full border border-white/40 bg-white/10 px-4 py-2 font-medium">
                {l}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-white/75">What you see depends on the weather on the day.</p>
        </div>
      </section>

      {/* ── 3. What is included, and who can fly ───────────────────────── */}
      <section className="bg-cloud">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 lg:grid-cols-2 lg:py-20">
          <div className="card-panel p-6 lg:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate2">{product.name}</p>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="figure text-6xl text-navy">{pounds(product.pricePence)}</span>
              <span className="text-inkMuted">per person</span>
            </p>
            <ul className="mt-5 space-y-3">
              {included.map((t) => (
                <li key={t} className="flex gap-3">
                  <Tick />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7">
              <Buttons />
            </div>
            <p className="mt-4 text-sm text-inkMuted">Pay by card, Apple Pay or Google Pay. Your confirmation arrives straight away.</p>
          </div>

          <div className="space-y-6">
            <div id="who-can-fly" className="card scroll-mt-24 p-6">
              <h2 className="text-2xl">Who can fly</h2>
              <p className="mt-1 text-inkMuted">Gliders are built to limits, so everybody flying needs to be:</p>
              <ul className="mt-4 space-y-2.5">
                {eligibility.map((e) => (
                  <li key={e.id} className="flex gap-3">
                    <Tick />
                    <span>
                      {e.label}
                      {e.hint && <span className="block text-sm text-inkMuted">{e.hint}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-inkMuted">
                Somebody who does not meet these on the day cannot fly and cannot be refunded, so please check before you
                book. Not sure? Ring the office on{' '}
                <a href={`tel:${club.office.tel.replace(/\s/g, '')}`} className="link whitespace-nowrap">
                  {club.office.tel}
                </a>
                .
              </p>
            </div>
            <div className="card border-l-4 border-good p-6">
              <h2 className="text-2xl">If the weather stops us</h2>
              <p className="mt-2 text-ink">
                Gliding depends on the weather and we will not fly you unless it is safe. If we have to cancel, you choose
                another date online, free. Your voucher is valid for twelve months.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── The gift ───────────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-deep text-white">
        <Image src="/img/camphill-wing-walk.jpg" alt="A club member walks a glider’s wing across the airfield at Camphill as the sun sets behind." fill sizes="100vw" className="-z-10 object-cover object-[60%_50%]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-deep via-deep/80 to-deep/20" />
        <div className="mx-auto max-w-6xl px-4 py-14 lg:py-20">
          <h2 className="display max-w-xl text-4xl text-white lg:text-5xl">
            A present they will <em className="!text-windsock">talk about for years</em>
          </h2>
          <p className="mt-3 max-w-xl text-lg text-white/90">
            For a birthday, a retirement, Christmas, or somebody who has always looked up. The voucher reaches you by email
            in seconds, ready to print or forward. They choose their own date, any time in the next twelve months.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/gift" className="pill-accent">
              Give a flight as a gift
            </Link>
            <Link href="/redeem" className="pill-ghost">
              I have a voucher
            </Link>
          </div>
        </div>
      </section>

      {/* ── 5. Reviews — only when there are real ones ─────────────────── */}
      {reviews.length > 0 && (
        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 lg:py-20">
            <h2 className="display text-4xl lg:text-5xl">
              What people <em>said afterwards</em>
            </h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.slice(0, 6).map((r) => (
                <li key={r.name + r.text.slice(0, 20)} className="card p-6">
                  <blockquote className="text-ink">“{r.text}”</blockquote>
                  <p className="mt-3 text-sm text-inkMuted">
                    {r.name} · {r.where}
                    {r.when ? ` · ${r.when}` : ''}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {Object.entries(reviewLinks)
                .filter(([, href]) => href)
                .map(([name, href]) => (
                  <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="link">
                    Read our reviews on {name[0].toUpperCase() + name.slice(1)}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ))}
            </p>
          </div>
        </section>
      )}

      {/* ── 6. Questions, and finding us ───────────────────────────────── */}
      <section id="questions" className="scroll-mt-24 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:py-20">
          <div>
            <h2 className="display text-4xl lg:text-5xl">
              Questions <em>people ask</em>
            </h2>
            <div className="card mt-6 divide-y divide-skyLine">
              {faq.map((f) => (
                <details key={f.q} className="group px-5">
                  <summary className="tap w-full cursor-pointer list-none justify-between gap-4 py-4 text-lg font-semibold text-navy [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180">
                      <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </summary>
                  <p className="max-w-prose2 pb-5 text-ink">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
          <div className="space-y-6">
            <div className="card p-6">
              <h2 className="text-2xl">Find us</h2>
              <p className="mt-2 text-ink">{club.place}</p>
              <p className="mt-1 text-inkMuted">The only gliding club in the Peak District, on the hill above Great Hucklow and Bradwell.</p>
              <p className="mt-4">
                <a href={club.mapUrl} target="_blank" rel="noopener noreferrer" className="pill-line">
                  Open in Google Maps
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>
            </div>
            <div className="card p-6">
              <h2 className="text-2xl">Rather talk to somebody?</h2>
              <p className="mt-2 text-ink">
                Ring the office on{' '}
                <a href={`tel:${club.office.tel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
                  {club.office.tel}
                </a>
                .
              </p>
              <p className="text-inkMuted">{club.office.hours}.</p>
              <p className="mt-2">
                <a href={`mailto:${club.email}`} className="link break-all">
                  {club.email}
                </a>
              </p>
            </div>
            <div className="card p-6">
              <h2 className="text-2xl">Want more than one flight?</h2>
              <p className="mt-2 text-ink">
                The club runs five-day residential courses in the summer and trains new pilots all year round.
              </p>
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                <Link href="/courses" className="tap link">
                  Courses, from five days to four weeks
                </Link>
                <Link href="/membership" className="tap link">
                  Learning to fly with us
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. The club ────────────────────────────────────────────────── */}
      <section id="the-club" className="scroll-mt-24 bg-cloud">
        <div className="mx-auto max-w-6xl px-4 py-14 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center">
            <div>
              <h2 className="display text-4xl lg:text-5xl">
                Welcome to <em>Camphill</em>
              </h2>
              <div className="mt-4 max-w-prose2 space-y-3 text-lg text-ink">
                {welcome.text.map((t) => (
                  <p key={t.slice(0, 30)}>{t}</p>
                ))}
              </div>
            </div>
            <figure className="relative aspect-[4/3] overflow-hidden rounded-card shadow-lift">
              <Image src="/img/camphill-launch-point-from-above.jpg" alt="The launch point at Camphill from the air: gliders lined up on the grass at the edge of the hill, green fields beyond." fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </figure>
          </div>

          <h3 className="display mt-14 max-w-3xl text-3xl">{welcome.offersTitle}</h3>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {welcome.offers.map((o) => (
              <li key={o.href}>
                <Link href={o.href} className="card-interactive block h-full p-6">
                  <span className="block text-2xl font-semibold text-navy">{o.title}</span>
                  <span className="mt-2 block text-inkMuted">{o.text}</span>
                  <span className="mt-4 block font-semibold text-sky">Find out more</span>
                </Link>
              </li>
            ))}
          </ul>

          <h3 className="display mt-14 max-w-3xl text-3xl">{welcome.featuresTitle}</h3>
          <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {welcome.features.map((f) => (
              <li key={f.title} className="border-l-4 border-sky pl-4">
                <p className="text-xl font-semibold text-navy">{f.title}</p>
                <p className="mt-1 text-inkMuted">{f.text}</p>
              </li>
            ))}
          </ul>

          <div className="card mt-14 grid gap-4 p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:p-8">
            <div>
              <h3 className="display text-3xl">{welcome.historyTitle}</h3>
              <p className="mt-2 max-w-prose2 text-inkMuted">{welcome.historyText}</p>
            </div>
            <Link href="/history" className="pill-line justify-self-start">
              Explore our history
            </Link>
          </div>
        </div>
      </section>

      <section className="ground-dark">
        <div className="mx-auto max-w-6xl px-4 py-14 pb-28 text-center sm:pb-14 lg:py-20">
          <h2 className="display mx-auto max-w-2xl text-4xl text-white lg:text-5xl">
            Ready when <em>you are</em>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-white/90">
            {pounds(product.pricePence)} per person. Choose a date now, or give the voucher and let them choose.
          </p>
          <div className="mt-6 flex justify-center">
            <Buttons dark />
          </div>
        </div>
      </section>

      {/* On a phone the way to book is always within reach of a thumb. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-deep px-4 py-3 shadow-lift sm:hidden no-print">
        <div className="flex items-center justify-between gap-3">
          <p className="text-white">
            <strong className="text-lg">{pounds(product.pricePence)}</strong> <span className="text-sm text-white/80">per person</span>
          </p>
          <Link href="/book" className="pill-accent !min-h-[44px] !px-6 !py-2">
            Book a flight
          </Link>
        </div>
      </div>
    </>
  );
}
