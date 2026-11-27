import BookFlow from '@/components/fly/BookFlow';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import { availability, type Availability } from '@/lib/fly';
import { PRODUCTS, SESSIONS, club, eligibility, pounds } from '@/content/fly';
import { stripeReady, stripeTestKey } from '@/lib/stripe';

export const metadata = { title: 'Book a flight' };
// The places left are read afresh for every visitor.
export const dynamic = 'force-dynamic';

/** BOOK A FLIGHT — pick a date, say who is flying, pay. */
export default async function BookPage({ searchParams }: { searchParams: Promise<{ stopped?: string }> }) {
  const { stopped } = await searchParams;
  let openings: Availability[] = [];
  try {
    const admin = adminClient();
    if (admin) openings = await availability(admin);
  } catch {
    // Not set up yet: the form says how to book by telephone.
  }
  const product = PRODUCTS[0];
  return (
    <>
      <FlyHead
        eyebrow="Glider Flight Experience"
        title={
          <>
            Book <em>a flight</em>
          </>
        }
        lead={`${pounds(product.pricePence)} per person, everything included. Three short steps, then payment.`}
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
          sessions={Object.fromEntries(Object.entries(SESSIONS).map(([id, s]) => [id, s.label]))}
          limits={eligibility}
          product={{ id: product.id, name: product.name, pricePence: product.pricePence, max: product.max }}
          test={!stripeReady() || stripeTestKey()}
          termsUrl={club.termsUrl}
          officeTel={club.office.tel}
        />
      </FlyBody>
    </>
  );
}
