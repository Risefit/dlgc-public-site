import Link from 'next/link';
import type { Metadata } from 'next';
import MembershipForm from '@/components/fly/MembershipForm';
import { Closing, InfoHero } from '@/components/fly/Info';
import { adminClient } from '@/lib/supabase/admin';
import { club } from '@/content/fly';
import { fileUrl, membershipFormPdf } from '@/content/public-site';
import { canYouHelp, dataNote, declarations, guardianConsent, heardHint, medicalChoices, membershipTypes, notes, reducedFees, soloDeclaration } from '@/content/membership-form';

export const metadata: Metadata = {
  title: 'Apply for membership',
  description: 'Apply to join the Derbyshire & Lancashire Gliding Club as a flying member: the club’s application form, filled in online.',
};
export const dynamic = 'force-dynamic';

/**
 * APPLY FOR MEMBERSHIP — the club's paper form as a page to fill in. What it
 * asks and says is in src/content/membership-form.ts. What is typed goes to
 * the office (/office) and nowhere else. The paper form is still offered at
 * the foot for anybody who would rather post one.
 */
export default function ApplyPage() {
  const open = Boolean(adminClient());
  return (
    <>
      <InfoHero eyebrow="Membership" title="Apply for membership" lead="The club’s application for flying membership, filled in here. About ten minutes. Nothing is paid now: the office will tell you the fee and how to pay it." crumbs={[{ href: '/membership', text: 'Membership' }]} />
      <div className="bg-cloud">
        <div className="mx-auto max-w-4xl px-4 py-10 lg:py-14">
          {!open && (
            <p role="status" className="card mb-6 border-l-4 border-warn px-5 py-4 text-ink">
              Sending this form online is not switched on yet. Until it is, please use the paper form at the foot of the page, or ring the office on{' '}
              <a href={`tel:${club.office.tel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
                {club.office.tel}
              </a>
              .
            </p>
          )}
          <MembershipForm
            types={[...membershipTypes]}
            reduced={[...reducedFees]}
            declarations={declarations}
            medical={medicalChoices.map((m) => ({ id: m.id, text: m.text }))}
            solo={soloDeclaration}
            guardian={guardianConsent}
            notes={notes}
            dataNote={dataNote}
            canYouHelp={canYouHelp}
            heardHint={heardHint}
            officeTel={club.office.tel}
            feesUrl={fileUrl('2026/02/Membership-fees-2026.pdf')}
          />
          <div className="card mt-8 p-5">
            <h2 className="text-xl">Rather do it on paper?</h2>
            <p className="mt-1 text-ink">
              Print the form, sign it and post it to DLGC, Camphill, Great Hucklow, Buxton, SK17 8RQ.{' '}
              <a href={fileUrl(membershipFormPdf.file)} target="_blank" rel="noopener noreferrer" className="link font-semibold">
                {membershipFormPdf.label} (PDF)<span className="sr-only">, opens in a new tab</span>
              </a>
            </p>
            <p className="mt-2">
              <Link href="/membership" className="tap link">
                Back to Membership
              </Link>
            </p>
          </div>
        </div>
      </div>
      <Closing />
    </>
  );
}
