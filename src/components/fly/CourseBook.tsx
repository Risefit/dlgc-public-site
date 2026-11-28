'use client';

import { useState, useTransition } from 'react';
import { joinWaitingList, startCourseOrder } from '@/app/(site)/course-actions';

/**
 * BOOK A PLACE ON A COURSE — choose the dates, say who is coming, pay the
 * deposit. One page, top to bottom, like booking a flight.
 *
 * WHEN A COURSE IS FULL the same form joins its waiting list instead: the
 * same few questions, no payment, and the button says so. People already
 * waiting come first, so a course with a waiting list is not sold past them
 * even if a place has come free.
 *
 * "4 places left" is the real number, handed down by the server, which
 * decides again when the button is pressed: if the last place went while
 * somebody was typing, they are told and nothing is charged.
 *
 * Everything it shows is handed to it by the page. It imports nothing from
 * the site's content.
 */

export type RunChoice = { key: string; start: string; label: string; left: number; waiting: number; canBook: boolean; started: boolean };

const box = 'w-full rounded-lg border-2 border-skyLine bg-white px-4 py-3 text-ink focus:border-sky focus:outline-none';
const label = 'mb-1.5 block font-medium text-navy';

export default function CourseBook({
  courseName,
  runs,
  first,
  price,
  deposit,
  depositPence,
  balance,
  terms,
  criteria,
  criteriaHref,
  offerDays,
  test,
  max,
}: {
  courseName: string;
  runs: RunChoice[];
  /** the dates to start on (from a link), if any */
  first?: string;
  price: string;
  deposit: string;
  depositPence: number;
  balance: string;
  /** how the deposit works, sentence by sentence */
  terms: string[];
  /** who can come: the course page's own list */
  criteria: [string, string][];
  criteriaHref: string;
  offerDays: number;
  /** true while payments are in test mode */
  test: boolean;
  max: number;
}) {
  const open = runs.filter((r) => !r.started);
  const [runKey, setRunKey] = useState((open.find((r) => r.start === first) ?? open.find((r) => r.canBook) ?? open[0])?.key ?? '');
  const [people, setPeople] = useState<{ name: string; under18: boolean }[]>([{ name: '', under18: false }]);
  const [consent, setConsent] = useState(false);
  const [criteriaOk, setCriteriaOk] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [leaving, setLeaving] = useState(false);

  const run = open.find((r) => r.key === runKey) ?? null;
  const waitingMode = Boolean(run && !run.canBook);
  const most = run && run.canBook ? Math.max(1, Math.min(max, run.left)) : max;
  const count = Math.min(people.length, most);
  const money = (pence: number) => `£${(pence / 100).toLocaleString('en-GB')}`;
  const anyUnder18 = people.slice(0, count).some((p) => p.under18);

  function setCount(n: number) {
    const q = Math.max(1, Math.min(most, n));
    setPeople((list) => Array.from({ length: q }, (_, i) => list[i] ?? { name: '', under18: false }));
  }
  function pick(r: RunChoice) {
    setRunKey(r.key);
    setProblem(null);
    if (r.canBook && people.length > r.left) setPeople((list) => list.slice(0, Math.max(1, r.left)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setProblem(null);
    if (!run) return setProblem('Please choose the dates first.');
    const send = { run: run.key, people: people.slice(0, count), consent, criteria: criteriaOk, terms: termsOk, buyerName, email, phone, website };
    startTransition(async () => {
      let r;
      try {
        r = waitingMode ? await joinWaitingList(send) : await startCourseOrder(send);
      } catch {
        r = { ok: false as const, message: 'That did not go through. Check your connection and try again. Nothing has been charged.' };
      }
      if (r.ok) {
        setLeaving(true);
        window.location.assign(r.go);
      } else {
        setProblem(r.message);
        document.getElementById('course-problem')?.scrollIntoView({ block: 'center' });
      }
    });
  }

  if (open.length === 0) {
    return (
      <div className="card border-l-4 border-warn p-6">
        <h2 className="text-2xl">No dates to book just now</h2>
        <p className="mt-2 max-w-prose2 text-ink">This year’s {courseName} has started or finished. Next year’s dates will be put here when the club has set them.</p>
      </div>
    );
  }

  const busy = pending || leaving;
  const step = (n: number, title: string) => (
    <h2 className="flex items-center gap-3 text-2xl">
      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-base font-semibold text-white">
        {n}
      </span>
      {title}
    </h2>
  );
  const status = (r: RunChoice) =>
    r.canBook ? `${r.left} ${r.left === 1 ? 'place' : 'places'} left` : r.left > 0 ? 'Waiting list: people are ahead of you' : r.waiting > 0 ? `Full · ${r.waiting} on the waiting list` : 'Full · join the waiting list';

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      {/* ── 1. The dates ────────────────────────────────────────────────── */}
      <section aria-labelledby="run-h" className="card p-5 sm:p-6">
        <div id="run-h">{step(1, open.length === 1 ? 'The dates' : 'Choose your dates')}</div>
        <div role="radiogroup" aria-label="Course dates" className="mt-5 grid gap-3">
          {open.map((r) => (
            <label
              key={r.key}
              data-run={r.start}
              className={`tap w-full cursor-pointer justify-between gap-3 rounded-card border-2 px-4 py-3 transition-colors ${runKey === r.key ? 'border-navy bg-skyTint' : 'border-skyLine bg-white hover:border-sky'}`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <input type="radio" name="run" value={r.key} checked={runKey === r.key} onChange={() => pick(r)} className="h-5 w-5 shrink-0 accent-navy" />
                <span className="text-lg font-semibold text-navy">{r.label}</span>
              </span>
              <span className={`shrink-0 text-right text-sm font-medium ${r.canBook ? 'text-good' : 'text-warn'}`}>{status(r)}</span>
            </label>
          ))}
        </div>
        {waitingMode && (
          <p role="status" className="mt-4 rounded-card border-l-4 border-warn bg-warnTint px-4 py-3 text-ink" id="waiting-note">
            <strong>These dates are full.</strong> Join the waiting list below: it costs nothing. If a place comes free we email you a link to take it by paying the {deposit} deposit, and keep it for you for {offerDays} days.
          </p>
        )}
      </section>

      {/* ── 2. Who is coming ────────────────────────────────────────────── */}
      <section aria-labelledby="who-h" className="card p-5 sm:p-6">
        <div id="who-h">{step(2, 'Who is coming')}</div>
        <div className="mt-5 max-w-xs">
          <label htmlFor="course-count" className={label}>
            How many places
          </label>
          <select id="course-count" className={box} value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {Array.from({ length: most }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-4 space-y-4">
          {people.slice(0, count).map((p, i) => (
            <div key={i} className="grid gap-x-5 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div>
                <label htmlFor={`course-name-${i}`} className={label}>
                  {count === 1 ? 'Name of the person coming' : `Person ${i + 1}: name`}
                </label>
                <input
                  id={`course-name-${i}`}
                  className={box}
                  autoComplete={i === 0 ? 'name' : 'off'}
                  maxLength={120}
                  value={p.name}
                  onChange={(e) => setPeople((list) => list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                />
              </div>
              <label className="tap cursor-pointer gap-2.5">
                <input type="checkbox" checked={p.under18} onChange={(e) => setPeople((list) => list.map((x, j) => (j === i ? { ...x, under18: e.target.checked } : x)))} className="h-6 w-6 shrink-0 accent-navy" />
                <span className="text-ink">
                  Under 18<span className="sr-only">: person {i + 1}</span>
                </span>
              </label>
            </div>
          ))}
        </div>
        {anyUnder18 && (
          <label className="tap mt-4 cursor-pointer items-start gap-3 rounded-card bg-sunken px-4 py-3" id="consent-box">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-navy" />
            <span className="text-ink">I am the parent or guardian of everybody here who is under 18, or I have their parent or guardian’s consent to book this for them.</span>
          </label>
        )}

        {!waitingMode && (
          <div className="mt-6">
            <h3 className="text-lg">Who can come</h3>
            <dl className="mt-2 divide-y divide-skyLine border-y border-skyLine">
              {criteria.map(([k, v]) => (
                <div key={k} className="grid gap-x-5 gap-y-0.5 py-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="font-semibold text-navy">{k}</dt>
                  <dd className="text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <label className="tap mt-3 cursor-pointer items-start gap-3">
              <input type="checkbox" checked={criteriaOk} onChange={(e) => setCriteriaOk(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-navy" id="criteria-ok" />
              <span className="text-ink">Everybody coming meets these.</span>
            </label>
            <p>
              <a href={criteriaHref} target="_blank" rel="noopener noreferrer" className="tap link">
                About the course<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </div>
        )}
      </section>

      {/* ── 3. Your details ─────────────────────────────────────────────── */}
      <section aria-labelledby="you-h" className="card p-5 sm:p-6">
        <div id="you-h">{step(3, 'Your details')}</div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="course-buyer" className={label}>
              Your name
            </label>
            <input id="course-buyer" className={box} autoComplete="name" maxLength={120} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="course-email" className={label}>
              Email address
            </label>
            <input id="course-email" type="email" inputMode="email" className={box} autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
            <p className="mt-1 text-sm text-inkMuted">{waitingMode ? 'We email you here if a place comes free.' : 'Your confirmation and receipt are sent here.'}</p>
          </div>
          <div>
            <label htmlFor="course-phone" className={label}>
              Mobile number <span className="font-normal text-inkMuted">(optional)</span>
            </label>
            <input id="course-phone" type="tel" inputMode="tel" className={box} autoComplete="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} />
            <p className="mt-1 text-sm text-inkMuted">Only used by the club about this course.</p>
          </div>
        </div>
        {/* A box people never see. A program filling in every box gives itself away. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>
      </section>

      {/* ── Summary, and the button ─────────────────────────────────────── */}
      <section aria-label="Summary" className="card-panel p-5 sm:p-6">
        {waitingMode ? (
          <>
            <h2 className="text-2xl">Join the waiting list</h2>
            <p className="mt-2 text-ink">
              {courseName}
              {run ? `, ${run.label}` : ''}. <strong>Nothing to pay now.</strong>
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl">To pay now</h2>
            <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1.5">
              <dt className="text-ink">
                {courseName}
                {run ? `, ${run.label}` : ''}
              </dt>
              <dd className="text-right text-inkMuted">{price} per person</dd>
              <dt className="text-ink">
                Deposit{count > 1 ? `, ${count} × ${deposit}` : ''}
              </dt>
              <dd className="text-right text-2xl font-semibold text-navy" id="course-total">
                {money(depositPence * count)}
              </dd>
              <dt className="text-inkMuted">Balance, paid to the club later</dt>
              <dd className="text-right text-inkMuted">
                {balance}
                {count > 1 ? ' each' : ''}
              </dd>
            </dl>
            <ul className="mt-4 max-w-prose2 list-disc space-y-1 pl-6 text-ink marker:text-sky">
              {terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <label className="tap mt-3 cursor-pointer items-start gap-3">
              <input type="checkbox" checked={termsOk} onChange={(e) => setTermsOk(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-navy" id="terms-ok" />
              <span className="text-ink">I have read how the deposit works, and agree to it.</span>
            </label>
          </>
        )}
        <div aria-live="polite" id="course-problem" className="mt-4">
          {problem && (
            <p role="alert" className="rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">
              {problem}
            </p>
          )}
        </div>
        <button type="submit" disabled={busy} className="pill-solid mt-2 w-full justify-center !py-4 text-lg disabled:opacity-60 sm:w-auto sm:px-10" id="course-submit">
          {busy ? 'One moment…' : waitingMode ? 'Join the waiting list' : test ? `Continue to test payment of ${money(depositPence * count)}` : `Pay the ${money(depositPence * count)} deposit`}
        </button>
        <p className="mt-3 text-sm text-inkMuted">
          {waitingMode
            ? 'You can come off the list at any time from the link we email you.'
            : test
              ? 'Payments are in test mode: no money is taken.'
              : 'You pay on Stripe’s secure page by card, Apple Pay or Google Pay. Your place is kept for half an hour while you do.'}
        </p>
      </section>
    </form>
  );
}
