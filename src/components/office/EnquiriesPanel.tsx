'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { deleteEnquiry, setEnquiryDone, type EnquiryRow, type Outcome } from '@/app/office/actions';
import { Badge } from '@/components/ui';

/**
 * What the website has been sent: membership applications and requests for a
 * place on a course. Each opens to show everything the person typed, in the
 * order the form asked it. Deal with it, mark it done, and delete it once it
 * is copied to wherever the club keeps such things.
 */
export default function EnquiriesPanel({ ready, rows }: { ready: boolean; rows: EnquiryRow[] }) {
  const router = useRouter();
  const [said, setSaid] = useState<Outcome | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fresh = rows.filter((r) => r.status === 'new');
  const done = rows.filter((r) => r.status === 'done');

  function run(job: () => Promise<Outcome>) {
    startTransition(async () => {
      let o: Outcome;
      try {
        o = await job();
      } catch {
        o = { ok: false, message: 'That did not go through. Check your connection and try again.' };
      }
      setSaid(o);
      setAsking(null);
      router.refresh();
    });
  }
  const when = (at: string) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const item = (r: EnquiryRow) => (
    <li key={r.id} data-enquiry={r.id}>
      <details className="group px-4 sm:px-5">
        <summary className="tap w-full cursor-pointer list-none flex-wrap justify-between gap-x-4 gap-y-1 py-3 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">
            <span className="font-semibold text-navy">{r.name}</span> <Badge tone={r.kind === 'membership' ? 'reference' : 'neutral'}>{r.kind === 'membership' ? 'Membership application' : 'Course request'}</Badge>
            <span className="block text-sm text-inkMuted">
              {r.subject} · {when(r.at)}
            </span>
          </span>
          <span className="text-sm font-semibold text-sky group-open:hidden">Open</span>
          <span className="hidden text-sm font-semibold text-sky group-open:inline">Close</span>
        </summary>
        <div className="pb-4">
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            <a href={`mailto:${r.email}`} className="tap link break-all">
              {r.email}
            </a>
            {r.phone && (
              <a href={`tel:${r.phone.replace(/[^0-9+]/g, '')}`} className="tap link whitespace-nowrap">
                {r.phone}
              </a>
            )}
          </p>
          <dl className="mt-2 divide-y divide-skyLine border-y border-skyLine">
            {r.pairs.map(([q, a], i) => (
              <div key={i} className="grid gap-x-5 gap-y-0.5 py-2 sm:grid-cols-[15rem_minmax(0,1fr)]">
                <dt className="text-inkMuted">{q}</dt>
                <dd className="whitespace-pre-line break-words text-ink">{a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" disabled={pending} onClick={() => run(() => setEnquiryDone(r.id, r.status === 'new'))} className="tap rounded-lg bg-navy px-4 font-semibold text-white disabled:opacity-60">
              {r.status === 'new' ? 'Mark as dealt with' : 'Put back among the new ones'}
            </button>
            {asking === r.id ? (
              <>
                <button type="button" disabled={pending} onClick={() => run(() => deleteEnquiry(r.id))} className="tap rounded-lg bg-bad px-4 font-semibold text-white disabled:opacity-60">
                  Yes, delete for good
                </button>
                <button type="button" onClick={() => setAsking(null)} className="tap rounded-lg border border-navy/40 px-4 font-semibold text-navy">
                  Keep
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setAsking(r.id)} className="tap rounded-lg border border-bad/60 px-4 font-semibold text-bad hover:bg-badTint">
                Delete<span className="sr-only"> what {r.name} sent</span>
              </button>
            )}
          </p>
        </div>
      </details>
    </li>
  );

  return (
    <section aria-labelledby="enq-h" className="card p-5 lg:p-6">
      <h2 id="enq-h" className="text-2xl">
        Applications and course requests{' '}
        {fresh.length > 0 && (
          <span className="align-middle">
            <Badge tone="warn">{fresh.length} new</Badge>
          </span>
        )}
      </h2>
      <p className="mt-1 max-w-prose2 text-inkMuted">
        Sent from the website’s membership application and course pages. Nobody has paid anything: get in touch, then mark it as dealt with. Delete an entry once you have copied it to where the club keeps its records.
      </p>
      {!ready && (
        <p role="alert" className="mt-4 rounded-lg border border-warn bg-warnTint px-4 py-3 text-warn">
          The table for these is not in the database yet. Paste <code>supabase/setup.sql</code> into Supabase → SQL Editor and run it (it is safe to run again), then reload this page.
        </p>
      )}
      <div aria-live="polite" className="mt-3" id="enq-result">
        {said && (
          <p role={said.ok ? 'status' : 'alert'} className={`rounded-lg border px-3 py-2 ${said.ok ? 'border-good bg-goodTint text-good' : 'border-bad bg-badTint text-bad'}`}>
            {said.message}
          </p>
        )}
      </div>
      {ready && fresh.length === 0 && <p className="mt-3 text-ink">Nothing new.</p>}
      {fresh.length > 0 && <ul className="mt-3 divide-y divide-skyLine rounded-card border border-skyLine bg-white">{fresh.map(item)}</ul>}
      {done.length > 0 && (
        <>
          <h3 className="mt-6 text-lg">
            Dealt with <span className="font-normal text-inkMuted">({done.length})</span>
          </h3>
          <ul className="mt-2 divide-y divide-skyLine rounded-card border border-skyLine bg-white">{done.map(item)}</ul>
        </>
      )}
    </section>
  );
}
