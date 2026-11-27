import Link from 'next/link';
import GiftForm from '@/components/fly/GiftForm';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { PRODUCTS, club, pounds } from '@/content/fly';
import { stripeReady, stripeTestKey } from '@/lib/stripe';

export const metadata = { title: 'Give a flight as a gift' };

/** GIVE A FLIGHT — pay now; whoever holds the voucher chooses the date. */
export default async function GiftPage({ searchParams }: { searchParams: Promise<{ stopped?: string }> }) {
  const { stopped } = await searchParams;
  const product = PRODUCTS[0];
  return (
    <>
      <FlyHead
        eyebrow="Gift voucher"
        title={
          <>
            Give <em>a flight</em>
          </>
        }
        lead={`${pounds(product.pricePence)}. The voucher reaches you by email in seconds, ready to print or forward. They choose their own date, any time in the next twelve months.`}
      />
      <FlyBody>
        {stopped && (
          <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
            You came back before paying, so nothing has been charged.
          </p>
        )}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <GiftForm product={{ id: product.id, name: product.name, pricePence: product.pricePence, max: product.max }} test={!stripeReady() || stripeTestKey()} termsUrl={club.termsUrl} />
          <aside className="space-y-4 text-sm text-ink">
            <div className="card p-5">
              <p className="font-semibold text-navy">How it works</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                <li>Pay here. Your voucher arrives at once.</li>
                <li>Print it, or forward the link.</li>
                <li>They pick a date online and come and fly.</li>
              </ol>
            </div>
            <div className="card p-5">
              <p className="font-semibold text-navy">Do they need to be a certain size?</p>
              <p className="mt-1">
                Yes: gliders are built to limits.{' '}
                <Link href="/#who-can-fly" className="link">
                  See who can fly
                </Link>{' '}
                before you buy.
              </p>
            </div>
          </aside>
        </div>
      </FlyBody>
    </>
  );
}
