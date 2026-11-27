import Link from 'next/link';
import type { Metadata } from 'next';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { club } from '@/content/fly';

export const metadata: Metadata = { title: 'Page not found' };

/** A public page that is not there: a voucher code that is not known, or an address that was mistyped. */
export default function FlyNotFound() {
  return (
    <>
      <FlyHead eyebrow="Not found" title={<>We could not <em>find that</em></>} lead="The address may have been mistyped, or the page may have moved." />
      <FlyBody>
        <div className="card max-w-2xl p-6">
          <p className="text-ink">
            If you followed a link from a voucher or a booking email, check that the whole link was copied. If it still does not open, ring the office on{' '}
            <a href={`tel:${club.office.tel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
              {club.office.tel}
            </a>{' '}
            and we will find your booking.
          </p>
          <p className="mt-5 flex flex-wrap gap-3">
            <Link href="/" className="pill-solid">
              Glider Flight Experience
            </Link>
            <Link href="/redeem" className="pill-line">
              Use a voucher
            </Link>
            <Link href="/contact" className="pill-line">
              Contact the club
            </Link>
          </p>
        </div>
      </FlyBody>
    </>
  );
}
