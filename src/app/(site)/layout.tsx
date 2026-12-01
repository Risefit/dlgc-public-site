import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { club } from '@/content/fly';
import { SITE_MENU, contact } from '@/content/public-site';
import { FlyMenu } from '@/components/fly/FlyMenu';
import { stripeReady, stripeTestKey } from '@/lib/stripe';
import { flyAddress } from '@/lib/fly-orders';

/**
 * THE PUBLIC PAGES — everything a visitor sees.
 *
 * They sell the Glider Flight Experience, take a booking and a payment, and
 * look after vouchers; and they carry everything the club says about itself:
 * membership, courses, the fleet, visiting pilots and the rest. The sales
 * words and prices are in src/content/fly.ts; the club's information pages
 * are in src/content/public-site.ts; and nowhere else.
 *
 * While the club has no Stripe account the pages run in test mode and say so
 * in a strip across the top, and search engines are asked to stay away. Once
 * STRIPE_SECRET_KEY is set (a live key) the strip goes and the pages can be
 * found.
 */

const live = () => stripeReady() && !stripeTestKey();

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(flyAddress()),
    title: { absolute: 'Glider Flight Experience in the Peak District · Derbyshire & Lancashire Gliding Club', template: '%s · Derbyshire & Lancashire Gliding Club' },
    description:
      'Fly a glider over the Peak District from Camphill, with an instructor. A winch launch to a thousand feet or more and around ten minutes in the air. £119. Book a date or give it as a gift.',
    robots: live() ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { title: 'Fly a glider over the Peak District', description: 'A winch launch from Camphill with an instructor. £119. Book a date or give it as a gift.', images: ['/img/camphill-windsock-approach.jpg'], type: 'website' },
  };
}

export default function FlyLayout({ children }: { children: ReactNode }) {
  const test = !live();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-navy focus:shadow-lift">
        Skip to main content
      </a>
      {test && (
        <p className="bg-warnTint px-4 py-2 text-center text-sm font-medium text-warn no-print" role="status">
          Preview: <span className="hidden sm:inline">payments are in test mode. </span>No money is taken and nothing real is booked.
        </p>
      )}
      <header className="sticky top-0 z-40 bg-deep text-white shadow-card no-print">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <Link href="/" className="tap min-w-0 gap-2.5 font-semibold">
            {/* The club's own crest. On a white disc because it is drawn in navy:
                reversed out of the dark bar its lettering would be lost. */}
            <Image src="/dlgc-logo.png" alt="" width={56} height={56} priority className="h-12 w-12 shrink-0 rounded-full bg-white object-cover ring-1 ring-white/30 lg:h-14 lg:w-14" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate sm:hidden">
                <abbr title="Derbyshire and Lancashire Gliding Club" className="no-underline">
                  DLGC
                </abbr>
              </span>
              <span className="hidden truncate sm:block">Derbyshire &amp; Lancashire</span>
              <span className="block truncate text-sm font-normal text-white/80">
                <span className="hidden sm:inline">Gliding Club · </span>Camphill
              </span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <FlyMenu groups={SITE_MENU} membersUrl={club.membersUrl} />
            {/* The members' portal is another website. Below 768px there is no room for this beside "Book": it is the first thing in the Menu instead. */}
            <a href={club.membersUrl} className="pill-ghost hidden !min-h-[44px] !px-4 !py-2 md:inline-flex" data-members>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.6" />
                <path d="M2.5 14c.6-2.7 2.8-4.2 5.5-4.2s4.9 1.5 5.5 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              Members<span className="sr-only">’ sign-in</span>
            </a>
            <Link href="/book" className="pill-accent !min-h-[44px] !px-4 !py-2 sm:!px-5">
              <span>
                Book<span className="hidden sm:inline"> a flight</span>
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="bg-deep text-white/85 no-print">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <nav aria-label="The whole site" className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-5">
            {SITE_MENU.map((g) => (
              <div key={g.title}>
                <p className="font-semibold text-white">{g.title}</p>
                <ul className="mt-2 text-sm">
                  {g.items.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="tap text-white underline decoration-white/40 underline-offset-4">
                        {l.text}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="mt-10 grid gap-8 border-t border-white/15 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="font-semibold text-white">Our location</p>
              <address className="mt-2 text-sm not-italic">
                {contact.address.slice(1).map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </address>
              <p className="mt-2 text-sm">
                <a href={club.mapUrl} target="_blank" rel="noopener noreferrer" className="tap text-white underline decoration-white/40 underline-offset-4">
                  Open in Google Maps<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>
            </div>
            <div>
              <p className="font-semibold text-white">Contact us</p>
              <ul className="mt-2 text-sm">
                {contact.phones.map((p) => (
                  <li key={p.name}>
                    {p.name}:{' '}
                    <a href={`tel:${p.tel.replace(/\s/g, '')}`} className="tap whitespace-nowrap font-semibold text-white underline decoration-white/40 underline-offset-4">
                      {p.tel}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="text-sm">
                <a href={`mailto:${club.email}`} className="tap break-all text-white underline decoration-white/40 underline-offset-4">
                  {club.email}
                </a>
              </p>
            </div>
            <div>
              <p className="font-semibold text-white">Office hours</p>
              <p className="mt-2 text-sm">{club.office.hours}.</p>
              <p className="mt-2 text-sm">Glider Flight Experiences run from March until October.</p>
            </div>
            <div>
              <p className="font-semibold text-white">Follow the club</p>
              <ul className="mt-2 text-sm">
                {[
                  [club.facebook, 'Facebook'],
                  [club.instagram, 'Instagram'],
                  [club.termsUrl, 'Flight experience terms (PDF)'],
                ].map(([href, text]) => (
                  <li key={href}>
                    <a href={href} target="_blank" rel="noopener noreferrer" className="tap text-white underline decoration-white/40 underline-offset-4">
                      {text}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
                <li>
                  <a href={club.membersUrl} className="tap text-white underline decoration-white/40 underline-offset-4">
                    Members’ sign-in
                  </a>
                </li>
                <li>
                  <Link href="/office" className="tap text-white/80 underline decoration-white/30 underline-offset-4">
                    Staff sign-in
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <p className="mt-8 text-sm text-white/70">
            © {new Date().getFullYear()} {club.name}. Gliding at Camphill since 1935.
          </p>
        </div>
      </footer>
    </div>
  );
}
