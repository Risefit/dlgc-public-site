import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CourseBook, { type RunChoice } from '@/components/fly/CourseBook';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import { courseStates } from '@/lib/courses';
import { todayAtClub } from '@/lib/fly';
import { COURSE_PLACES, OFFER_DAYS, courseRuns, courseSale, depositTerms, money } from '@/content/courses';
import { courseCriteria, coursePage } from '@/content/public-site';
import { club } from '@/content/fly';
import { stripeReady, stripeTestKey } from '@/lib/stripe';

// The places left are read afresh for every visitor.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
  const sale = courseSale((await params).course);
  return sale ? { title: `Book: ${sale.name}`, description: `Book a place on ${sale.name} online and pay the ${money(sale.depositPence)} deposit.` } : {};
}

/**
 * BOOK A PLACE ON A COURSE — the dates with the places left on each, who is
 * coming, and the deposit. A course that is full offers its waiting list on
 * the same page. ?run=2027-07-05 opens it on those dates.
 */
export default async function CourseBookPage({ params, searchParams }: { params: Promise<{ course: string }>; searchParams: Promise<{ run?: string; stopped?: string }> }) {
  const { course } = await params;
  const { run, stopped } = await searchParams;
  const sale = courseSale(course);
  const page = coursePage(course);
  if (!sale || !page) notFound();

  const today = todayAtClub();
  let offline = true;
  let runs: RunChoice[] = [];
  try {
    const admin = adminClient();
    if (admin) {
      const states = await courseStates(admin);
      runs = courseRuns(sale.id).map((r) => {
        const s = states.get(r.key);
        return { key: r.key, start: r.start, label: r.label, left: s?.left ?? 0, waiting: s?.waiting ?? 0, canBook: s?.canBook ?? false, started: s?.started ?? r.start <= today };
      });
      offline = false;
    }
  } catch {
    // The database is not set up yet: said below.
  }
  const terms = depositTerms(sale);

  return (
    <>
      <FlyHead
        eyebrow="Book a course"
        title={
          <>
            {sale.name}: <em>book a place</em>
          </>
        }
        lead={`${money(sale.pricePence)} per person. A deposit of ${money(sale.depositPence)} books your place; you get a confirmation and a receipt by email.`}
      />
      <FlyBody>
        <p className="mb-6">
          <Link href={`/courses/${sale.id}`} className="tap link font-semibold">
            <span aria-hidden="true">← </span>About {sale.name}
          </Link>
        </p>
        {stopped && (
          <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
            You came back before paying, so nothing has been charged and no place is booked. Your place was kept for a few minutes; fill in the form again to carry on.
          </p>
        )}
        {offline ? (
          <div className="card border-l-4 border-warn p-6" id="course-offline">
            <h2 className="text-2xl">Online booking is not switched on yet</h2>
            <p className="mt-2 max-w-prose2 text-ink">
              It will be here shortly. Until then, to reserve a place email{' '}
              <a href={`mailto:${club.email}?subject=${encodeURIComponent(sale.name)}`} className="link break-all">
                {club.email}
              </a>
              .
            </p>
          </div>
        ) : (
          <CourseBook
            courseName={sale.name}
            runs={runs}
            first={typeof run === 'string' ? run : undefined}
            price={money(sale.pricePence)}
            deposit={money(sale.depositPence)}
            depositPence={sale.depositPence}
            balance={money(sale.pricePence - sale.depositPence)}
            terms={terms}
            criteria={courseCriteria}
            criteriaHref={`/courses/${sale.id}`}
            offerDays={OFFER_DAYS}
            test={!stripeReady() || stripeTestKey()}
            max={COURSE_PLACES}
          />
        )}
      </FlyBody>
    </>
  );
}
