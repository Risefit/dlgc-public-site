import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Closing, InfoHero } from '@/components/fly/Info';
import { COURSE_PAGES, courseWeeks, fileUrl, soloInSummer } from '@/content/public-site';
import { courseSale, money } from '@/content/courses';

/** COURSES — the two the club runs, side by side, each leading to its own page. */

const title = 'Courses';
const lead = 'Two ways to learn in one go: four weeks in the summer with solo as the aim, or five days living at the club. Book either online.';
const hero = COURSE_PAGES[1].hero!;

export const metadata: Metadata = {
  title,
  description: 'Gliding courses at Camphill in the Peak District: Solo in Summer, a four-week course aiming for your first solo, and five-day residential courses. Book online with a deposit.',
  openGraph: { title, description: lead, images: [fileUrl(hero.file)] },
};

export default function Courses() {
  const weeks = courseWeeks();
  const fiveDay = courseSale('five-day')!;
  const facts: Record<string, [string, string][]> = {
    'solo-in-summer': [
      ['Length', soloInSummer.length],
      ['When', soloInSummer.when],
      ['Price', soloInSummer.price],
      ['To book', soloInSummer.deposit],
      ['Places', soloInSummer.places],
      ['Afterwards', soloInSummer.after],
    ],
    'five-day': [
      ['Length', 'Five days, living at the club'],
      ['When', weeks.map((w) => w.label).join(' · ')],
      ['Price', `${money(fiveDay.pricePence)} per person`],
      ['To book', `${money(fiveDay.depositPence)} deposit per person, paid online when you book`],
      ['Places', 'Six people at most on each course'],
      ['Includes', 'Flying fees, five nights’ accommodation from Sunday, and all main meals'],
    ],
  };
  return (
    <>
      <InfoHero eyebrow="Learn in one go" title={title} lead={lead} hero={hero} />
      <div className="bg-cloud">
        <ul className="mx-auto grid max-w-6xl gap-6 px-4 py-10 lg:grid-cols-2 lg:py-14">
          {COURSE_PAGES.map((c) => (
            <li key={c.slug} className="card-panel flex flex-col overflow-hidden">
              {c.hero && (
                <div className="relative aspect-[16/9] bg-sunken">
                  <Image src={fileUrl(c.hero.file)} alt={c.hero.alt} fill sizes="(min-width: 1024px) 36rem, 100vw" className="object-cover" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-6">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate2">{c.eyebrow}</p>
                <h2 className="display mt-1 text-3xl">{c.title}</h2>
                <p className="mt-2 text-inkMuted">{c.card}</p>
                <dl className="mt-4 divide-y divide-skyLine border-y border-skyLine">
                  {facts[c.slug].map(([k, v]) => (
                    <div key={k} className="grid gap-x-4 py-2.5 sm:grid-cols-[7rem_minmax(0,1fr)]">
                      <dt className="font-semibold text-navy">{k}</dt>
                      <dd className="text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-auto flex flex-wrap gap-2.5 pt-5">
                  <Link href={`/courses/${c.slug}/book`} className="pill-solid">
                    Book a place<span className="sr-only">: {c.title}</span>
                  </Link>
                  <Link href={`/courses/${c.slug}`} className="pill-line">
                    {c.title}: the details
                  </Link>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <Closing />
    </>
  );
}
