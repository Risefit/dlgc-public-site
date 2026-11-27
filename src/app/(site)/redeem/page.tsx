import Link from 'next/link';
import BookFlow from '@/components/fly/BookFlow';
import { FlyBody, FlyHead } from '@/components/fly/parts';
import { adminClient } from '@/lib/supabase/admin';
import { availability, canChange, getSlot, getVoucher, longDay, sessionLabel, tidyCode, todayAtClub, type Availability } from '@/lib/fly';
import { CHANGE_UNTIL_DAYS, PRODUCTS, SESSIONS, club, eligibility, productById } from '@/content/fly';

export const metadata = { title: 'Use a voucher', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export const dynamic = 'force-dynamic';

/**
 * USE A VOUCHER, OR CHANGE A DATE — /redeem?code=…
 *
 * Without a code: a box to type one into. With one: the calendar, to give an
 * unused voucher its date or to move a booking to another. The code is all
 * that is asked for — it is long and random, and holding it is what entitles
 * somebody to choose the date.
 */
export default async function RedeemPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code: given } = await searchParams;
  const code = tidyCode(given);
  const admin = adminClient();

  let voucher = null;
  let slot = null;
  let openings: Availability[] = [];
  let broken = false;
  if (code && admin) {
    try {
      voucher = await getVoucher(admin, code);
      if (voucher && (voucher.status === 'unused' || voucher.status === 'booked')) {
        slot = await getSlot(admin, voucher.slot_id);
        openings = await availability(admin, voucher.valid_until);
      }
    } catch {
      broken = true;
    }
  }
  const usable = voucher && (voucher.status === 'unused' || voucher.status === 'booked');
  const expired = voucher && voucher.valid_until < todayAtClub();
  const moving = voucher?.status === 'booked';
  const tooLate = moving && voucher && !canChange(voucher, slot);
  const product = productById(voucher?.product ?? '') ?? PRODUCTS[0];
  const tel = (
    <a href={`tel:${club.office.tel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
      {club.office.tel}
    </a>
  );

  return (
    <>
      <FlyHead
        eyebrow={moving ? 'Your booking' : 'Voucher'}
        title={
          moving ? (
            <>
              Change <em>your date</em>
            </>
          ) : (
            <>
              Choose <em>your date</em>
            </>
          )
        }
        lead={moving && slot ? `You are booked for ${longDay(slot.day)}, ${sessionLabel(slot.session).toLowerCase()}. Pick another session and it is moved at once.` : 'Have a gift voucher? Pick the day you would like to fly.'}
      />
      <FlyBody>
        {!code || !usable || expired || tooLate || broken ? (
          <div className="max-w-xl space-y-6">
            {given && !code && <p role="alert" className="rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">A voucher code looks like FLY-ABCDE-FGHJK-MNPQR. Please check yours.</p>}
            {code && broken && <p role="alert" className="rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">Vouchers cannot be looked up just now. Please try again in a few minutes.</p>}
            {code && !broken && !voucher && <p role="alert" className="rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">That voucher code is not one we know. Check it, or ring the office on {tel}.</p>}
            {voucher && (voucher.status === 'void' || voucher.status === 'held') && <p role="alert" className="rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">That voucher is not in use. Ring the office on {tel}.</p>}
            {voucher?.status === 'flown' && <p className="rounded-card border-l-4 border-good bg-goodTint px-4 py-3 text-ink">That voucher has been flown. We hope you enjoyed it.</p>}
            {usable && expired && <p role="alert" className="rounded-card border-l-4 border-warn bg-warnTint px-4 py-3 text-ink">That voucher ran out on {longDay(voucher!.valid_until)}. Ring the office on {tel} and we will see what we can do.</p>}
            {usable && !expired && tooLate && (
              <p role="alert" className="rounded-card border-l-4 border-warn bg-warnTint px-4 py-3 text-ink">
                Dates can be changed online until {CHANGE_UNTIL_DAYS} days before the flight. Yours is too close now, so please ring the office on {tel}.{' '}
                <Link href={`/v/${code}`} className="link">
                  Back to my booking
                </Link>
              </p>
            )}
            <form action="/redeem" method="get" className="card p-5 sm:p-6">
              <label htmlFor="code" className="mb-1.5 block font-medium text-navy">
                Voucher code
              </label>
              <input id="code" name="code" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} defaultValue={given ?? ''} placeholder="FLY-ABCDE-FGHJK-MNPQR" className="w-full rounded-lg border-2 border-skyLine bg-white px-4 py-3 font-mono text-lg uppercase tracking-wider text-ink focus:border-sky focus:outline-none" />
              <p className="mt-1.5 text-sm text-slate2">It is on your voucher and in your confirmation email. Capitals or not, with or without the dashes.</p>
              <button type="submit" className="pill-solid mt-4">
                Find my voucher
              </button>
            </form>
            <p className="text-inkMuted">
              A voucher from before this year, with a number and no code? Ring the office on {tel} ({club.office.hours}) and they will book you in.
            </p>
          </div>
        ) : (
          <>
            {voucher!.rebook && !moving && (
              <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
                We had to cancel your flight. We are sorry. Choose any date below and it is yours, at no cost.
              </p>
            )}
            <BookFlow
              mode={moving ? 'move' : 'voucher'}
              openings={openings}
              sessions={Object.fromEntries(Object.keys(SESSIONS).map((id) => [id, sessionLabel(id)]))}
              limits={eligibility}
              product={{ id: product.id, name: product.name, pricePence: product.pricePence, max: 1 }}
              code={code}
              current={voucher!.slot_id}
              test={false}
              termsUrl={club.termsUrl}
              officeTel={club.office.tel}
            />
          </>
        )}
      </FlyBody>
    </>
  );
}
