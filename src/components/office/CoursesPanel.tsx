'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Outcome } from '@/app/office/actions';
import { addCoursePlace, cancelCoursePlace, offerCoursePlace, removeFromWaitingList, withdrawCourseOffer, type CourseList, type CoursePerson, type CoursesData } from '@/app/office/course-actions';
import { Badge } from '@/components/ui';

/**
 * THE COURSES, AS STAFF SEE THEM (/office): for each course on its dates, who
 * is booked, who has been offered a place, and who is waiting, in order.
 *
 *   - cancel a place (it asks twice). The seat is free again at once
 *   - when a place is free and somebody is waiting, offer it to them: they
 *     are emailed a link to pay the deposit, and the place is kept for them
 *   - enter a booking the office took itself, so the website cannot sell
 *     that place again
 *
 * No money moves from this page. A refund is made in the club's Stripe
 * account; the message after cancelling says whether the terms allow one.
 */
export default function CoursesPanel({ data }: { data: CoursesData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [said, setSaid] = useState<Outcome | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [run_, setRun] = useState(data.courses.find((c) => c.daysToStart > 0)?.key ?? '');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');

  function run(job: () => Promise<Outcome>, after?: () => void) {
    startTransition(async () => {
      let o: Outcome;
      try {
        o = await job();
      } catch {
        o = { ok: false, message: 'That did not go through. Check your connection and try again.' };
      }
      setSaid(o);
      setAsking(null);
      if (o.ok) after?.();
      router.refresh();
      document.getElementById('courses-result')?.scrollIntoView({ block: 'center' });
    });
  }
  const when = (at: string) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const box = 'w-full rounded-lg border-2 border-skyLine bg-white px-4 py-3 text-ink focus:border-sky focus:outline-none';
  const small = 'tap rounded-lg border-2 border-skyLine bg-white px-3.5 text-sm font-semibold text-navy transition-colors hover:border-sky disabled:opacity-50';
  const danger = 'tap rounded-lg border border-bad/60 px-3.5 text-sm font-semibold text-bad hover:bg-badTint disabled:opacity-50';

  const contact = (p: CoursePerson) => (
    <span className="block text-sm text-inkMuted">
      {p.buyer && p.buyer !== p.name ? `Booked by ${p.buyer} · ` : ''}
      {p.email && (
        <a href={`mailto:${p.email}`} className="link break-all">
          {p.email}
        </a>
      )}
      {p.email && p.phone ? ' · ' : ''}
      {p.phone && (
        <a href={`tel:${p.phone.replace(/[^0-9+]/g, '')}`} className="link whitespace-nowrap">
          {p.phone}
        </a>
      )}
    </span>
  );
  const twice = (p: CoursePerson, ask: string, yes: string, job: () => Promise<Outcome>) =>
    asking === `${ask}:${p.id}` ? (
      <span className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending} onClick={() => run(job)} className="tap rounded-lg bg-bad px-3.5 text-sm font-semibold text-white disabled:opacity-60">
          {yes}
        </button>
        <button type="button" onClick={() => setAsking(null)} className={small}>
          Keep
        </button>
      </span>
    ) : (
      <button type="button" disabled={pending} onClick={() => setAsking(`${ask}:${p.id}`)} className={danger}>
        {ask}
        <span className="sr-only">: {p.name}</span>
      </button>
    );

  const course = (c: CourseList) => {
    const taken = c.booked.length + c.offered.length + c.held;
    const free = Math.max(0, c.places - taken);
    const over = c.daysToStart <= 0;
    return (
      <li key={c.key} data-course={c.key}>
        <details className="group px-4 sm:px-5" open={!over && (c.booked.length > 0 || c.waiting.length > 0 || c.offered.length > 0)}>
          <summary className="tap w-full cursor-pointer list-none flex-wrap justify-between gap-x-4 gap-y-1 py-3 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">
              <span className="font-semibold text-navy">{c.name}</span>
              <span className="block text-ink">{c.label}</span>
              <span className="block text-sm text-inkMuted">{over ? 'Started or finished' : `Starts in ${c.daysToStart} ${c.daysToStart === 1 ? 'day' : 'days'}`}</span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <Badge tone={free === 0 ? 'warn' : 'reference'}>
                {c.booked.length} of {c.places} booked
              </Badge>
              {c.held > 0 && <Badge tone="neutral">{c.held} paying now</Badge>}
              {c.offered.length > 0 && <Badge tone="neutral">{c.offered.length} offered</Badge>}
              {c.waiting.length > 0 && <Badge tone="warn">{c.waiting.length} waiting</Badge>}
              <span className="text-sm font-semibold text-sky group-open:hidden">Open</span>
              <span className="hidden text-sm font-semibold text-sky group-open:inline">Close</span>
            </span>
          </summary>
          <div className="space-y-5 pb-5">
            {free > 0 && c.waiting.length > 0 && !over && (
              <p role="status" className="rounded-lg border border-warn bg-warnTint px-4 py-3 text-ink" data-free>
                <strong>
                  {free} {free === 1 ? 'place is' : 'places are'} free and {c.waiting.length} {c.waiting.length === 1 ? 'person is' : 'people are'} waiting.
                </strong>{' '}
                The website will not sell {free === 1 ? 'it' : 'them'} to anybody else while somebody is waiting. Offer {free === 1 ? 'it' : 'them'} to the top of the list below.
              </p>
            )}

            <div>
              <h4 className="font-semibold text-navy">Booked</h4>
              {c.booked.length === 0 ? (
                <p className="mt-1 text-inkMuted">Nobody yet.</p>
              ) : (
                <ol className="mt-1 divide-y divide-skyLine border-y border-skyLine">
                  {c.booked.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5" data-booked={p.id}>
                      <span className="min-w-0">
                        <span className="font-semibold text-navy">{p.name}</span> {p.under18 && <Badge tone="neutral">Under 18</Badge>} {p.demo && <Badge tone="warn">Test</Badge>}
                        {contact(p)}
                        <span className="block text-sm text-inkMuted">
                          {p.paid ? `Deposit of ${data.deposit} paid online${p.demo ? ' (test: no money)' : ''} · ${p.orderRef ?? ''} · ` : 'Entered by the office · '}
                          {when(p.at)}
                          {p.note ? ` · ${p.note}` : ''}
                        </span>
                      </span>
                      {twice(p, 'Cancel this place', 'Yes, cancel it', () => cancelCoursePlace(p.id))}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {c.offered.length > 0 && (
              <div>
                <h4 className="font-semibold text-navy">Offered a place, deposit not yet paid</h4>
                <ul className="mt-1 divide-y divide-skyLine border-y border-skyLine">
                  {c.offered.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5" data-offered={p.id}>
                      <span className="min-w-0">
                        <span className="font-semibold text-navy">{p.name}</span>
                        {contact(p)}
                        <span className="block text-sm text-inkMuted">
                          Kept for them until {p.until ? when(p.until) : 'soon'}. Their link: <span className="break-all font-mono text-xs">{p.link}</span>
                        </span>
                      </span>
                      <button type="button" disabled={pending} onClick={() => run(() => withdrawCourseOffer(p.id))} className={small}>
                        Withdraw the offer<span className="sr-only">: {p.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h4 className="font-semibold text-navy">Waiting list{c.waiting.length > 0 ? ', in order' : ''}</h4>
              {c.waiting.length === 0 ? (
                <p className="mt-1 text-inkMuted">Nobody is waiting.</p>
              ) : (
                <ol className="mt-1 divide-y divide-skyLine border-y border-skyLine">
                  {c.waiting.map((p, i) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5" data-waiting={p.id}>
                      <span className="min-w-0">
                        <span className="font-semibold text-navy">
                          {i + 1}. {p.name}
                        </span>{' '}
                        {p.under18 && <Badge tone="neutral">Under 18</Badge>}
                        {contact(p)}
                        <span className="block text-sm text-inkMuted">
                          Joined {when(p.at)}
                          {p.note ? ` · ${p.note}` : ''}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <button type="button" disabled={pending || free === 0 || over} onClick={() => run(() => offerCoursePlace(p.id))} className="tap rounded-lg bg-navy px-3.5 text-sm font-semibold text-white disabled:opacity-50">
                          {p.paid ? 'Book them in' : 'Offer a place'}
                          <span className="sr-only"> ({p.name})</span>
                        </button>
                        {twice(p, 'Take off the list', 'Yes, take them off', () => removeFromWaitingList(p.id))}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              {c.waiting.length > 0 && free === 0 && !over && <p className="mt-1 text-sm text-inkMuted">“Offer a place” works when a place is free: cancel a booking first.</p>}
            </div>

            {c.cancelled.length > 0 && (
              <div>
                <h4 className="font-semibold text-navy">Cancelled</h4>
                <ul className="mt-1 text-sm text-inkMuted">
                  {c.cancelled.map((p) => (
                    <li key={p.id}>
                      {p.name}
                      {p.orderRef ? ` · ${p.orderRef}` : ''} · booked {when(p.at)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      </li>
    );
  };

  return (
    <section aria-labelledby="courses-h" className="card p-5 lg:p-6">
      <h2 id="courses-h" className="text-2xl">
        Courses
      </h2>
      <p className="mt-1 max-w-prose2 text-inkMuted">
        People book on the website and pay a {data.deposit} deposit; the balance is collected by the office. When a course is full, people join its waiting list. Cancelling a place here does not refund anything: refunds are made in the club’s Stripe account. Under the terms a deposit is kept if
        the person cancels fewer than {data.keptDays} days before the course starts.
      </p>
      {!data.ready && (
        <p role="alert" className="mt-4 rounded-lg border border-warn bg-warnTint px-4 py-3 text-warn">
          The table for course places is not in the database yet. Paste <code>supabase/setup.sql</code> into Supabase → SQL Editor and run it (it is safe to run again), then reload this page.
        </p>
      )}
      <div aria-live="polite" className="mt-3" id="courses-result">
        {said && (
          <div role={said.ok ? 'status' : 'alert'} className={`rounded-lg border px-3 py-2 ${said.ok ? 'border-good bg-goodTint text-good' : 'border-bad bg-badTint text-bad'}`}>
            <p>{said.message}</p>
            {said.ok && said.codes?.map((c) => (
              <p key={c} className="mt-1 break-all font-mono text-sm text-ink">
                {c}
              </p>
            ))}
          </div>
        )}
      </div>
      {data.ready && <ul className="mt-3 divide-y divide-skyLine rounded-card border border-skyLine bg-white">{data.courses.map(course)}</ul>}

      {data.ready && (
        <form
          className="mt-6 rounded-card bg-sunken p-4 sm:p-5"
          aria-labelledby="course-add-h"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => addCoursePlace({ run: run_, name, email, phone, note }),
              () => {
                setName('');
                setEmail('');
                setPhone('');
                setNote('');
              },
            );
          }}
        >
          <h3 id="course-add-h" className="text-lg">
            Enter a booking the office took itself
          </h3>
          <p className="mt-1 max-w-prose2 text-sm text-inkMuted">For a place reserved by telephone, or before the website took bookings. It takes one of the course’s places, so the website cannot sell it again. Do this for every booking the office already holds.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ca-run" className="mb-1 block text-sm font-medium text-navy">
                Course
              </label>
              <select id="ca-run" className={box} value={run_} onChange={(e) => setRun(e.target.value)}>
                <option value="">Choose…</option>
                {data.courses
                  .filter((c) => c.daysToStart > 0)
                  .map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.name}, {c.label}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label htmlFor="ca-name" className="mb-1 block text-sm font-medium text-navy">
                Name of the person coming
              </label>
              <input id="ca-name" className={box} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="off" />
            </div>
            <div>
              <label htmlFor="ca-email" className="mb-1 block text-sm font-medium text-navy">
                Their email <span className="font-normal text-inkMuted">(optional)</span>
              </label>
              <input id="ca-email" type="email" className={box} value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} autoComplete="off" />
            </div>
            <div>
              <label htmlFor="ca-phone" className="mb-1 block text-sm font-medium text-navy">
                Their telephone <span className="font-normal text-inkMuted">(optional)</span>
              </label>
              <input id="ca-phone" type="tel" className={box} value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} autoComplete="off" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ca-note" className="mb-1 block text-sm font-medium text-navy">
                How it was booked and paid for
              </label>
              <input id="ca-note" className={box} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} autoComplete="off" />
            </div>
          </div>
          <button type="submit" disabled={pending} className="tap mt-3 rounded-lg bg-navy px-5 font-semibold text-white disabled:opacity-60">
            Enter the booking
          </button>
        </form>
      )}
    </section>
  );
}
