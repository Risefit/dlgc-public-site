import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Closing, InfoHero } from '@/components/fly/Info';
import { club } from '@/content/fly';
import { VISITING_PAGES, contact, fileUrl, visiting } from '@/content/public-site';

/** Visiting pilots: finding us by air, what we offer, and the pages of detail. */

export const metadata: Metadata = {
  title: visiting.title,
  description: visiting.description,
  openGraph: { title: visiting.title, description: visiting.description, images: [fileUrl(visiting.hero.file)] },
};

const Tick = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="mt-1 shrink-0 text-good">
    <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.8" />
    <path d="M6 10.4l2.6 2.6L14 7.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function VisitingPilots() {
  return (
    <>
      <InfoHero eyebrow={visiting.eyebrow} title={visiting.title} lead={visiting.lead} hero={visiting.hero} />
      <div className="bg-cloud">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:py-14">
          <div className="card-panel p-6 lg:p-8">
            <h2 className="display text-3xl">Find us by air</h2>
            <p className="mt-4 font-mono text-lg text-ink">Camphill: {contact.byAir.position}</p>
            <p className="font-mono text-lg text-ink">{contact.byAir.radio}</p>
            <div role="note" className="mt-4 rounded-card border-2 border-bad bg-badTint p-4">
              <p className="font-semibold text-bad">Prior Permission Required</p>
              <p className="text-ink">Field surfaces and slopes unsuitable for powered aircraft without prior field briefing.</p>
            </div>
            <p className="mt-4 text-ink">
              Please call the office on{' '}
              <a href={`tel:${club.office.tel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
                {club.office.tel}
              </a>{' '}
              or{' '}
              <a href={`mailto:${club.email}`} className="link">
                email
              </a>{' '}
              in advance.
            </p>
          </div>
          <div className="card p-6 lg:p-8">
            <h2 className="display text-3xl">{visiting.offerTitle}</h2>
            <ul className="mt-4 space-y-2.5">
              {visiting.offer.map((t) => (
                <li key={t} className="flex gap-3">
                  <Tick />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 lg:py-16">
          <h2 className="display text-4xl">
            Information for <em>visiting pilots</em>
          </h2>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VISITING_PAGES.map((p) => (
              <li key={p.slug}>
                <Link href={`/visiting-pilots/${p.slug}`} className="card-interactive block h-full p-5">
                  <span className="block text-xl font-semibold text-navy">{p.menu}</span>
                  <span className="mt-1.5 block text-sm text-inkMuted">{p.description}</span>
                </Link>
              </li>
            ))}
          </ul>
          <figure className="mt-10">
            <div className="relative aspect-[16/9] overflow-hidden rounded-card bg-sunken shadow-lift lg:aspect-[21/9]">
              <Image src={fileUrl(visiting.photo.file)} alt={visiting.photo.alt} fill sizes="(min-width: 1152px) 72rem, 100vw" className="object-cover" />
            </div>
          </figure>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
            <Link href="/facilities" className="tap link">
              Clubhouse, bunkrooms and bar
            </Link>
            <Link href="/fleet" className="tap link">
              The club fleet
            </Link>
            <Link href="/vintage-rally" className="tap link">
              The Vintage Rally
            </Link>
          </p>
        </div>
      </section>
      <Closing />
    </>
  );
}
