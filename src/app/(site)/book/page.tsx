import BookFlow from '@/components/fly/BookFlow';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import { availability, seasonDays, seasonNow, sessionLabel, todayAtClub, type Availability } from '@/lib/fly';
import { PRODUCTS, SEASON, SESSIONS, club, eligibility, pounds } from '@/content/fly';
import { courseFacts, courseWeeks } from '@/content/public-site';
import { stripeReady, stripeTestKey } from '@/lib/stripe';

export const metadata = { title: 'Book a flight' };
// The places left are read afresh for every visitor.
export const dynamic = 'force-dynamic';

/**
 * THE BOOKING CALENDAR — pick a date for a flight, say who is flying, pay.
 * The same calendar marks the residential course weeks, so a visitor sees on
 * one page everything there is to come for. ?month=2027-07 opens it on a month.
 */
export default async function BookPage({ searchParams }: { searchParams: Promise<{ stopped?: string; month?: string }> }) {
  const { stopped, month } = await searchParams;
  const startMonth = typeof month === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(month) ? month : undefined;
  let openings: Availability[] = [];
  // Until the site has its database nothing can be booked online. The
  // calendar still shows the season, so a visitor can see when the club
  // flies, with the office's number to book by; it shows no "places left",
  // because nobody is counting them yet.
  let offline = true;
  try {
    const admin = adminClient();
    if (admin) {
      openings = await availability(admin);
      offline = false;
    }
  } catch {
    // The database is not set up yet: as above.
  }
  if (offline) {
    const today = todayAtClub();
    const { first, last } = seasonNow(today);
    let n = 0;
    openings = seasonDays(first > today ? first : today, last).flatMap((day) => SEASON.sessions.map((session) => ({ id: -++n, day, session, left: SEASON.places })));
  }
  const product = PRODUCTS[0];
  return (
    <>
      <FlyHead
        eyebrow="Booking calendar"
        title={
          <>
            Book <em>a flight</em>
          </>
        }
        lead={`${pounds(product.pricePence)} per person, everything included. Choose a day with places, then three short steps and payment.`}
      />
      <FlyBody>
        {stopped && (
          <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
            You came back before paying, so nothing has been charged. Your place was held for a few minutes; choose your
            date again to carry on.
          </p>
        )}
        <BookFlow
          mode="buy"
          openings={openings}
          sessions={Object.fromEntries(Object.keys(SESSIONS).map((id) => [id, sessionLabel(id)]))}
          offline={offline}
          limits={eligibility}
          product={{ id: product.id, name: product.name, pricePence: product.pricePence, max: product.max }}
          test={!stripeReady() || stripeTestKey()}
          termsUrl={club.termsUrl}
          officeTel={club.office.tel}
          courses={courseWeeks()}
          courseNote={courseFacts}
          today={todayAtClub()}
          startMonth={startMonth}
        />
      </FlyBody>
    </>
  );
}
