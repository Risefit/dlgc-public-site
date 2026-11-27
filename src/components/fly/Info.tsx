import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { club, pounds, PRODUCTS } from '@/content/fly';
import { COURSE_PAGES, GALLERY, contact, courseFacts, courseWeeks, fileUrl, type Block, type InfoPage, type Next, type Photo } from '@/content/public-site';
import EnquiryForm from '@/components/fly/EnquiryForm';

/**
 * THE CLUB'S PUBLIC INFORMATION PAGES — how a page from src/content/public-site.ts is
 * drawn. One layout for all of them: a photograph and a title across the top,
 * the club's words in a column that is comfortable to read, and beside it (or
 * under it on a phone) the next thing to do.
 *
 * Every page ends in an invitation — book a flight, join, ask about a course
 * or plan a visit — because a page that ends in nothing is where visitors
 * leave. Which one is set by `next` on the page.
 *
 * Runs on the server. Nothing here is interactive except <details>.
 */

const telHref = (tel: string) => `tel:${tel.replace(/\s/g, '')}`;

/** A paragraph's words, with [words](address) turned into links. */
export function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const [, words, href] = m;
    if (href.startsWith('/')) {
      parts.push(
        <Link key={m.index} href={href} className="link">
          {words}
        </Link>,
      );
    } else if (/^(tel:|mailto:)/.test(href)) {
      parts.push(
        <a key={m.index} href={href} className="link whitespace-nowrap">
          {words}
        </a>,
      );
    } else {
      parts.push(
        <a key={m.index} href={href} target="_blank" rel="noopener noreferrer" className="link">
          {words}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function Figure({ photo, sizes, shape = 'aspect-[3/2]' }: { photo: Photo; sizes: string; shape?: string }) {
  return (
    <figure>
      <div className={`relative ${shape} overflow-hidden rounded-card bg-sunken shadow-card`}>
        <Image src={fileUrl(photo.file)} alt={photo.alt} fill sizes={sizes} className="object-cover" />
      </div>
      {photo.credit && <figcaption className="mt-1.5 text-xs text-slate2">{photo.credit}</figcaption>}
    </figure>
  );
}

const DocIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-sky">
    <path d="M6 3h8l4 4v14H6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M14 3v4h4M9 13h6M9 17h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const Chevron = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180">
    <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Faq({ items }: { items: { q: string; a: string[] }[] }) {
  return (
    <div className="card divide-y divide-skyLine">
      {items.map((f) => (
        <details key={f.q} className="group px-5">
          <summary className="tap w-full cursor-pointer list-none justify-between gap-4 py-4 text-lg font-semibold text-navy [&::-webkit-details-marker]:hidden">
            {f.q}
            <Chevron />
          </summary>
          <div className="max-w-prose2 space-y-3 pb-5 text-ink">
            {f.a.map((p) => (
              <p key={p.slice(0, 40)}>
                <Rich text={p} />
              </p>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function Gallery() {
  return (
    <ul className="grid grid-flow-dense grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-4">
      {GALLERY.map((p, i) => {
        // Every seventh photograph is shown large.
        const big = i % 7 === 0;
        return (
          <li key={p.file} className={big ? 'col-span-2 md:row-span-2' : undefined}>
            <a
              href={fileUrl(p.file)}
              target="_blank"
              rel="noopener noreferrer"
              className={`group relative block overflow-hidden rounded-card bg-sunken shadow-card ${big ? 'aspect-[3/2] md:aspect-auto md:h-full' : 'aspect-[3/2]'}`}
            >
              <Image
                src={fileUrl(p.file)}
                alt={p.alt}
                fill
                sizes={big ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw'}
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="sr-only"> Opens the full photograph in a new tab.</span>
              {p.credit && <span className="absolute bottom-0 right-0 rounded-tl-lg bg-deep/80 px-2 py-0.5 text-xs text-white">{p.credit}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function ContactDetails() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="card p-6">
        <h2 className="text-2xl">Telephone</h2>
        <dl className="mt-3 space-y-1">
          {contact.phones.map((p) => (
            <div key={p.name} className="flex flex-wrap items-baseline justify-between gap-x-4">
              <dt className="text-inkMuted">{p.name}</dt>
              <dd>
                <a href={telHref(p.tel)} className="tap link whitespace-nowrap font-semibold">
                  {p.tel}
                </a>
              </dd>
            </div>
          ))}
        </dl>
        <h3 className="mt-5 text-lg">Office opening hours</h3>
        <ul className="mt-1 text-inkMuted">
          {contact.officeHours.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </div>
      <div className="card p-6">
        <h2 className="text-2xl">Write to us</h2>
        <p className="mt-3">
          <a href={`mailto:${contact.email}`} className="tap link break-all font-semibold">
            {contact.email}
          </a>
        </p>
        <address className="mt-3 not-italic text-ink">
          {contact.address.map((l) => (
            <span key={l} className="block">
              {l}
            </span>
          ))}
        </address>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
          {[
            [club.facebook, 'Facebook'],
            [club.instagram, 'Instagram'],
          ].map(([href, name]) => (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="tap link">
              {name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </p>
      </div>
      <div className="card p-6">
        <h2 className="text-2xl">Find us by road</h2>
        <p className="mt-3 text-ink">Camphill Farm, Great Hucklow, Derbyshire SK17 8RQ.</p>
        <p className="mt-1 text-inkMuted">
          Towing a trailer? See the{' '}
          <Link href="/visiting-pilots/hairpin" className="link">
            guidance for the hairpin
          </Link>{' '}
          on the way in from the A623.
        </p>
        <p className="mt-4">
          <a href={club.mapUrl} target="_blank" rel="noopener noreferrer" className="pill-line">
            Open in Google Maps
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </div>
      <div className="card p-6">
        <h2 className="text-2xl">Find us by air</h2>
        <p className="mt-3 font-mono text-ink">Camphill: {contact.byAir.position}</p>
        <p className="font-mono text-ink">{contact.byAir.radio}</p>
        <p className="mt-2 text-inkMuted">{contact.byAir.ppr}</p>
        <p className="mt-1 text-inkMuted">Please call the office or email in advance.</p>
      </div>
    </div>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        const key = `${b.t}-${i}`;
        switch (b.t) {
          case 'p':
            return (
              <p key={key} className="max-w-prose2 text-ink">
                <Rich text={b.text} />
              </p>
            );
          case 'h':
            return (
              <h2 key={key} id={b.id} className="display !mt-10 scroll-mt-24 text-3xl first:!mt-0">
                {b.text}
              </h2>
            );
          case 'courseWeeks':
            return (
              <ul key={key} className="grid gap-3 sm:grid-cols-3">
                {courseWeeks().map((w) => (
                  <li key={w.start} className="card flex flex-col p-4">
                    <span className="text-sm font-semibold uppercase tracking-[0.12em] text-slate2">Course week</span>
                    <span className="mt-1 text-lg font-semibold text-navy">{w.label}</span>
                    <span className="mt-1 text-inkMuted">{courseFacts.price} per person</span>
                    <Link href={`/book?month=${w.start.slice(0, 7)}`} className="tap link mt-auto pt-2 font-semibold">
                      Show on the calendar<span className="sr-only">: {w.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            );
          case 'enquire': {
            const course = COURSE_PAGES.find((c) => c.slug === b.course);
            if (!course) return null;
            // A course with dates offers them to choose from; one without asks to be told.
            const weeks = b.course === 'five-day' ? courseWeeks().map((w) => ({ start: w.start, label: w.label })) : [];
            return (
              <EnquiryForm
                key={key}
                course={b.course}
                courseName={course.title}
                weeks={weeks}
                button={weeks.length > 0 ? 'Ask for a place' : 'Tell me when the dates are announced'}
                officeTel={club.office.tel}
              />
            );
          }
          case 'list':
            return (
              <ul key={key} className="max-w-prose2 list-disc space-y-1.5 pl-6 text-ink marker:text-sky">
                {b.items.map((t) => (
                  <li key={t}>
                    <Rich text={t} />
                  </li>
                ))}
              </ul>
            );
          case 'facts':
            return (
              <dl key={key} className="card divide-y divide-skyLine">
                {b.items.map(([k, v]) => (
                  <div key={k} className="grid gap-x-6 gap-y-0.5 px-5 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
                    <dt className="font-semibold text-navy">{k}</dt>
                    <dd className="text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            );
          case 'photo':
            return <Figure key={key} photo={b.photo} sizes="(min-width: 1024px) 46rem, 100vw" />;
          case 'photos':
            return (
              <div key={key} className={`grid gap-3 ${b.photos.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                {b.photos.map((p) => (
                  <Figure key={p.file} photo={p} sizes="(min-width: 640px) 24rem, 100vw" shape={b.photos.length >= 3 ? 'aspect-[4/3]' : 'aspect-[3/2]'} />
                ))}
              </div>
            );
          case 'docs':
            return (
              <ul key={key} className="grid gap-3 sm:grid-cols-2">
                {b.items.map((d) => (
                  <li key={d.file}>
                    <a href={fileUrl(d.file)} target="_blank" rel="noopener noreferrer" className="card-interactive flex h-full min-h-[64px] items-center gap-3 px-4 py-3">
                      <DocIcon />
                      <span className="min-w-0">
                        <span className="block font-semibold text-navy">{d.label}</span>
                        <span className="block text-sm text-inkMuted">
                          {d.note ? `${d.note} · ` : ''}PDF<span className="sr-only">,</span> opens in a new tab
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            );
          case 'pages':
            return (
              <ul key={key} className="grid gap-4 sm:grid-cols-2">
                {b.items.map((p) => (
                  <li key={p.href}>
                    <Link href={p.href} className="card-interactive block h-full p-5">
                      <span className="block text-xl font-semibold text-navy">{p.title}</span>
                      <span className="mt-1.5 block text-inkMuted">{p.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            );
          case 'warning':
            return (
              <div key={key} role="note" className="rounded-card border-2 border-bad bg-badTint p-5">
                <p className="flex items-center gap-2 font-bold uppercase tracking-wide text-bad">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 3l10 18H2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                    <path d="M12 10v5M12 18v.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                  Warning
                </p>
                <div className="mt-2 max-w-prose2 space-y-3 text-ink">
                  {b.text.map((t) => (
                    <p key={t.slice(0, 40)}>{t}</p>
                  ))}
                </div>
              </div>
            );
          case 'note':
            return (
              <div key={key} className="card border-l-4 border-sky p-5">
                <h3 className="text-xl">{b.title}</h3>
                <div className="mt-1 max-w-prose2 space-y-2 text-ink">
                  {b.text.map((t) => (
                    <p key={t.slice(0, 40)}>
                      <Rich text={t} />
                    </p>
                  ))}
                </div>
              </div>
            );
          case 'quotes':
            return (
              <ul key={key} className="space-y-4">
                {b.items.map((q) => (
                  <li key={q.who}>
                    <figure className="card border-l-4 border-sky p-5 lg:p-6">
                      <blockquote className="max-w-prose2 text-ink">“{q.text}”</blockquote>
                      <figcaption className="mt-3 font-semibold text-navy">{q.who}</figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            );
          case 'faq':
            return <Faq key={key} items={b.items} />;
          case 'film':
            return (
              <a key={key} href={b.href} target="_blank" rel="noopener noreferrer" className="card-interactive group block overflow-hidden">
                <span className="relative block aspect-[16/9] bg-sunken">
                  <Image src={fileUrl(b.photo.file)} alt={b.photo.alt} fill sizes="(min-width: 1024px) 46rem, 100vw" className="object-cover" />
                  <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-deep/25">
                    <span className="grid h-16 w-16 place-items-center rounded-full bg-white/95 text-navy shadow-lift">
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </span>
                  </span>
                </span>
                <span className="block px-5 py-4 font-semibold text-navy">
                  {b.text}
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </a>
            );
          case 'gallery':
            return <Gallery key={key} />;
          case 'contact':
            return <ContactDetails key={key} />;
        }
      })}
    </>
  );
}

/** The band across the top of an information page. */
export function InfoHero({ eyebrow, title, lead, hero, crumbs }: { eyebrow: string; title: string; lead: string; hero?: Photo; crumbs?: { href: string; text: string }[] }) {
  return (
    <header className={`relative isolate overflow-hidden text-white ${hero ? 'bg-deep' : 'ground-dark'}`}>
      {hero && (
        <>
          <Image src={fileUrl(hero.file)} alt={hero.alt} fill priority sizes="100vw" className="-z-10 object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-deep via-deep/70 to-deep/30" />
        </>
      )}
      <div className={`mx-auto max-w-6xl px-4 pb-10 lg:pb-14 ${hero ? 'pt-28 sm:pt-40 lg:pt-56' : 'pt-10 lg:pt-14'}`}>
        {crumbs && (
          <nav aria-label="You are here" className="mb-3 text-sm">
            <ol className="flex flex-wrap gap-x-2 text-white/85">
              {crumbs.map((c) => (
                <li key={c.href} className="flex items-center gap-2">
                  <Link href={c.href} className="tap underline decoration-white/40 underline-offset-4 hover:text-white">
                    {c.text}
                  </Link>
                  <span aria-hidden="true">/</span>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/85">{eyebrow}</p>
        <h1 className="display mt-2 max-w-3xl text-4xl text-white sm:text-5xl lg:text-[4rem]">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-white/90 lg:text-xl">{lead}</p>
      </div>
    </header>
  );
}

const flight = PRODUCTS[0];

/** The next thing to do, beside the page on a wide screen. */
function Aside({ next }: { next: Next }) {
  return (
    <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
      {next === 'flight' && (
        <div className="card-panel p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate2">{flight.name}</p>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="figure text-5xl text-navy">{pounds(flight.pricePence)}</span>
            <span className="text-inkMuted">per person</span>
          </p>
          <p className="mt-2 text-inkMuted">{flight.line}</p>
          <div className="mt-4 flex flex-col gap-2.5">
            <Link href="/book" className="pill-solid justify-center">
              Book a flight
            </Link>
            <Link href="/gift" className="pill-line justify-center">
              Give as a gift
            </Link>
          </div>
        </div>
      )}
      {next === 'join' && (
        <div className="card-panel p-6">
          <h2 className="text-2xl">Come and try it first</h2>
          <p className="mt-2 text-inkMuted">The easiest way to find out whether gliding is for you is to fly. Then talk to us about joining.</p>
          <div className="mt-4 flex flex-col gap-2.5">
            <Link href="/book" className="pill-solid justify-center">
              Book a flight, {pounds(flight.pricePence)}
            </Link>
            <Link href="/membership/apply" className="pill-line justify-center">
              Apply for membership
            </Link>
            <Link href="/membership" className="pill-line justify-center">
              Membership and fees
            </Link>
          </div>
        </div>
      )}
      {next === 'course' && (
        <div className="card-panel p-6">
          <h2 className="text-2xl">Our courses</h2>
          <ul className="mt-3 space-y-3">
            {COURSE_PAGES.map((c) => (
              <li key={c.slug}>
                <Link href={`/courses/${c.slug}`} className="tap link font-semibold">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-2.5">
            <a href="tel:01298871207" className="pill-solid justify-center">
              Ring 01298 871207
            </a>
            <Link href={`/book?month=${courseWeeks()[0]?.start.slice(0, 7) ?? ''}`} className="pill-line justify-center">
              Course weeks on the calendar
            </Link>
          </div>
        </div>
      )}
      {next === 'visit' && (
        <div className="card-panel p-6">
          <h2 className="text-2xl">Planning a visit?</h2>
          <p className="mt-2 text-inkMuted">Please call the office or email in advance.</p>
          <div className="mt-4 flex flex-col gap-2.5">
            <a href={telHref(club.office.tel)} className="pill-solid justify-center">
              Ring {club.office.tel}
            </a>
            <Link href="/visiting-pilots" className="pill-line justify-center">
              Visiting pilots
            </Link>
          </div>
        </div>
      )}
      <div className="card p-5">
        <h2 className="text-xl">Talk to the office</h2>
        <p className="mt-2">
          <a href={telHref(club.office.tel)} className="tap link whitespace-nowrap font-semibold">
            {club.office.tel}
          </a>
        </p>
        <p className="text-sm text-inkMuted">{club.office.hours}.</p>
        <p className="mt-1">
          <a href={`mailto:${club.email}`} className="tap link break-all">
            {club.email}
          </a>
        </p>
      </div>
    </aside>
  );
}

/** The invitation every page ends on. */
export function Closing() {
  return (
    <section className="ground-dark no-print">
      <div className="mx-auto max-w-6xl px-4 py-14 text-center lg:py-16">
        <h2 className="display mx-auto max-w-2xl text-4xl text-white lg:text-5xl">
          See it <em>from the air</em>
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-lg text-white/90">
          A winch launch over the Peak District with one of our instructors. {pounds(flight.pricePence)} per person.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/book" className="pill-accent">
            Book a flight
          </Link>
          <Link href="/gift" className="pill-ghost">
            Give as a gift
          </Link>
        </div>
      </div>
    </section>
  );
}

export function InfoPageView({ page, crumbs }: { page: InfoPage; crumbs?: { href: string; text: string }[] }) {
  // The gallery and the contact page use the full width; the rest read better
  // in a column with the next step beside it.
  const wide = page.blocks.some((b) => b.t === 'gallery' || b.t === 'contact');
  return (
    <>
      <InfoHero eyebrow={page.eyebrow} title={page.title} lead={page.lead} hero={page.hero} crumbs={crumbs} />
      <div className="bg-cloud">
        {wide ? (
          <div className="mx-auto max-w-6xl space-y-5 px-4 py-10 lg:py-14">
            <Blocks blocks={page.blocks} />
          </div>
        ) : (
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14 lg:py-14">
            <article className="min-w-0 space-y-5">
              <Blocks blocks={page.blocks} />
            </article>
            <Aside next={page.next} />
          </div>
        )}
      </div>
      <Closing />
    </>
  );
}
