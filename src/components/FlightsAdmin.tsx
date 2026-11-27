'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { addSessions, cancelSession, issueVouchers, setFlown, setSession, voidTests, type FlightsData, type Outcome, type Session } from '@/app/office/actions';
import { Badge } from '@/components/ui';

/**
 * The Flights page as club staff use it (/office).
 *
 *   - what state payments are in (test, or live)
 *   - open sessions: a run of dates, which days of the week, morning or
 *     afternoon, and how many can fly in each
 *   - the sessions coming up, each opening to show who is booked, with their
 *     telephone number as a link to ring; close, reopen, or cancel for weather
 *   - issue a voucher by hand
 *
 * Nothing can be booked by the public on a day with no open session, so the
 * first job after setting up is to open some.
 */

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const DAYS = [
  [1, 'Mon'],
  [2, 'Tue'],
  [3, 'Wed'],
  [4, 'Thu'],
  [5, 'Fri'],
  [6, 'Sat'],
  [0, 'Sun'],
] as const;

export default function FlightsAdmin({ data }: { data: FlightsData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<Outcome | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [weekdays, setWeekdays] = useState<number[]>([6, 0]);
  const [sessions, setSessions] = useState<string[]>(['morning', 'afternoon']);
  const [capacity, setCapacity] = useState(3);
  const [all, setAll] = useState(false);
  const [vName, setVName] = useState('');
  const [vNote, setVNote] = useState('');
  const [vCount, setVCount] = useState(1);

  function run(key: string, job: () => Promise<Outcome>) {
    setBusy(key);
    startTransition(async () => {
      let o: Outcome;
      try {
        o = await job();
      } catch {
        o = { ok: false, message: 'That did not go through. Check your connection and try again.' };
      }
      setSaid(o);
      setBusy(null);
      router.refresh();
      document.getElementById('flights-result')?.scrollIntoView({ block: 'center' });
    });
  }
  const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

  const box = 'w-full rounded-lg border-2 border-skyLine bg-white px-4 py-3 text-ink focus:border-sky focus:outline-none';
  const small = 'tap rounded-lg border-2 border-skyLine bg-white px-3.5 py-2 text-sm font-semibold text-navy transition-colors hover:border-sky disabled:opacity-50';
  const chip = (on: boolean) => `tap rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${on ? 'border-navy bg-navy text-white' : 'border-skyLine bg-white text-navy hover:border-sky'}`;

  const upcoming = data.sessions.filter((s) => s.day >= data.today);
  // The whole season is hundreds of sessions. Show the ones that need looking
  // at — the next three weeks, and any with somebody in them or changed from
  // open — and the rest on request.
  const soon = new Date(`${data.today}T12:00:00Z`);
  soon.setUTCDate(soon.getUTCDate() + 21);
  const until = soon.toISOString().slice(0, 10);
  const first = upcoming[0]?.day ?? data.today;
  const firstWeeks = new Date(`${first}T12:00:00Z`);
  firstWeeks.setUTCDate(firstWeeks.getUTCDate() + 13);
  const startUntil = firstWeeks.toISOString().slice(0, 10);
  const matters = (s: Session) => s.day <= until || s.day <= startUntil || s.flyers.length > 0 || s.held > 0 || s.status !== 'open';
  const shown = all ? upcoming : upcoming.filter(matters);
  const booked = upcoming.reduce((n, s) => n + s.flyers.filter((f) => f.status === 'booked' && !f.demo).length, 0);

  if (!data.ready) {
    return (
      <p className="card border-l-4 border-warn px-5 py-4 text-ink">
        Flight sales are not set up yet: the tables have not been created in Supabase. Run{' '}
        <code>supabase/setup.sql</code> in the SQL editor, then reload this page.
      </p>
    );
  }

  return (
    <div className="space-y-10">
      <div id="flights-result" aria-live="polite" className="scroll-mt-6">
        {said && (
          <div role={said.ok ? 'status' : 'alert'} className={`rounded-card border-l-4 px-5 py-4 ${said.ok ? 'border-good bg-goodTint text-ink' : 'border-bad bg-badTint text-bad'}`}>
            <p>{said.message}</p>
            {said.ok && said.codes && (
              <ul className="mt-3 space-y-1">
                {said.codes.map((c) => (
                  <li key={c}>
                    <code className="rounded-control bg-white px-3 py-1.5 font-mono text-lg tracking-wider text-navy">{c}</code>
                  </li>
                ))}
              </ul>
            )}
            {said.ok && said.ring && said.ring.length > 0 && (
              <ul className="mt-3 divide-y divide-skyLine rounded-card bg-white px-4">
                {said.ring.map((r, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                    <span className="font-semibold text-navy">{r.name}</span>
                    <span className="flex flex-wrap gap-x-4 text-sm">
                      {r.phone && (
                        <a href={`tel:${r.phone.replace(/[^0-9+]/g, '')}`} className="link whitespace-nowrap font-semibold">
                          {r.phone}
                        </a>
                      )}
                      {r.email && <span className="break-all text-ink">{r.email}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* ── Where things stand ─────────────────────────────────────────── */}
      <section aria-label="Summary">
        <p className={`card mb-4 border-l-4 px-5 py-4 text-ink ${data.payments === 'live' ? 'border-good' : 'border-warn'}`}>
          {data.payments === 'live' ? (
            <>
              <strong>Payments are live.</strong> Customers pay by card, Apple Pay or Google Pay through Stripe.
            </>
          ) : data.payments === 'test' ? (
            <>
              <strong>Payments are on Stripe’s test key.</strong> The real payment page is shown but no money moves. Put the
              live key in Vercel to go live.
            </>
          ) : (
            <>
              <strong>Payments are in test mode.</strong> The club has no Stripe account connected, so the public pages say
              so and take no money. To go live, set <code>STRIPE_SECRET_KEY</code> and <code>STRIPE_WEBHOOK_SECRET</code> in
              Vercel.
            </>
          )}{' '}
          {!data.mail && 'Confirmation emails are not being sent yet (the club’s email sending is not set up); the customer’s thank-you page is their receipt.'}
        </p>
        <dl className="grid gap-4 sm:grid-cols-3">
          {[
            [String(booked), 'booked to fly on sessions coming up'],
            [String(data.waiting), 'vouchers bought with no date chosen yet'],
            [`£${(data.recent.pence / 100).toFixed(0)}`, `taken in the last 30 days, from ${data.recent.orders} ${data.recent.orders === 1 ? 'order' : 'orders'}`],
          ].map(([n, t]) => (
            <div key={t} className="card px-5 py-4">
              <dt className="figure text-4xl text-navy">{n}</dt>
              <dd className="mt-1 text-sm text-inkMuted">{t}</dd>
            </div>
          ))}
        </dl>
        {data.tests > 0 && (
          <p className="mt-4 flex flex-wrap items-center gap-3 text-sm text-inkMuted">
            {data.tests} test {data.tests === 1 ? 'booking is' : 'bookings are'} taking up places.
            <button
              type="button"
              className={small}
              disabled={pending}
              onClick={() => {
                if (window.confirm('Clear every test booking and free its place?')) run('tests', () => voidTests());
              }}
            >
              Clear the test bookings
            </button>
          </p>
        )}
      </section>

      {/* ── Open sessions ──────────────────────────────────────────────── */}
      <section aria-labelledby="open-h">
        <h2 id="open-h" className="display text-2xl lg:text-3xl">
          Open extra sessions
        </h2>
        <p className="mb-3 mt-1 max-w-prose2 text-inkMuted">
          {data.season} Nothing has to be opened by hand. Use this for anything outside that: a day out of season, or
          sessions that are missing. Sessions that already exist are left as they are.
        </p>
        <form
          className="card grid gap-5 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            run('add', () => addSessions({ from, to: to || from, weekdays, sessions, capacity }));
          }}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="s-from" className="mb-1.5 block text-sm font-medium text-navy">
                First date
              </label>
              <input id="s-from" type="date" required min={data.today} value={from} onChange={(e) => setFrom(e.target.value)} className={box} />
            </div>
            <div>
              <label htmlFor="s-to" className="mb-1.5 block text-sm font-medium text-navy">
                Last date
              </label>
              <input id="s-to" type="date" min={from || data.today} value={to} onChange={(e) => setTo(e.target.value)} className={box} />
            </div>
            <div>
              <label htmlFor="s-cap" className="mb-1.5 block text-sm font-medium text-navy">
                Places in each session
              </label>
              <input id="s-cap" type="number" inputMode="numeric" min={1} max={40} required value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className={box} />
            </div>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <div role="group" aria-label="Days of the week" className="flex flex-wrap gap-2">
              {DAYS.map(([n, name]) => (
                <button key={n} type="button" aria-pressed={weekdays.includes(n)} className={chip(weekdays.includes(n))} onClick={() => setWeekdays((w) => toggle(w, n))}>
                  {name}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Sessions" className="flex flex-wrap gap-2">
              {(['morning', 'afternoon'] as const).map((s) => (
                <button key={s} type="button" aria-pressed={sessions.includes(s)} className={chip(sessions.includes(s))} onClick={() => setSessions((x) => toggle(x, s))}>
                  {s === 'morning' ? 'Morning' : 'Afternoon'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <button type="submit" className="pill-solid disabled:opacity-50" disabled={pending}>
              {busy === 'add' ? 'Opening…' : 'Open these sessions'}
            </button>
          </div>
        </form>
      </section>

      {/* ── Sessions coming up ─────────────────────────────────────────── */}
      <section aria-labelledby="coming-h">
        <h2 id="coming-h" className="display text-2xl lg:text-3xl">
          Sessions coming up <span className="font-sans text-base font-normal tracking-normal text-slate2">{upcoming.length}</span>
        </h2>
        {upcoming.length === 0 ? (
          <p className="card mt-3 px-5 py-4 text-inkMuted">None yet. Until a session is open the public sales page offers vouchers and the office’s telephone number.</p>
        ) : (
          <>
            <p className="mt-1 max-w-prose2 text-inkMuted">
              {all
                ? 'Every session from today.'
                : 'The next few weeks of flying, and every later session that has somebody booked or has been closed or cancelled.'}
            </p>
            <ul className="card mt-3 divide-y divide-skyLine overflow-hidden">
              {shown.map((s) => (
                <SessionRow key={s.id} s={s} small={small} pending={pending} run={run} />
              ))}
            </ul>
            {upcoming.length > shown.length || all ? (
              <p className="mt-3">
                <button type="button" onClick={() => setAll((a) => !a)} className="tap rounded-lg border border-navy/40 px-4 font-semibold text-navy hover:bg-sky50">
                  {all ? 'Show only the ones that need looking at' : `Show all ${upcoming.length} sessions`}
                </button>
              </p>
            ) : null}
          </>
        )}
      </section>

      {/* ── A voucher by hand ──────────────────────────────────────────── */}
      <section aria-labelledby="issue-h">
        <h2 id="issue-h" className="display text-2xl lg:text-3xl">
          Issue a voucher by hand
        </h2>
        <p className="mb-3 mt-1 max-w-prose2 text-inkMuted">
          For a sale the office took by telephone, or to give somebody holding a voucher from the old system a code that
          works here. No payment is taken; the note says why it was issued.
        </p>
        <form
          className="card grid gap-4 p-5 sm:grid-cols-[1fr_1.4fr_7rem_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            run('issue', () => issueVouchers({ name: vName, note: vNote, quantity: vCount }));
          }}
        >
          <div>
            <label htmlFor="v-name" className="mb-1.5 block text-sm font-medium text-navy">
              For (optional)
            </label>
            <input id="v-name" type="text" maxLength={120} autoComplete="off" value={vName} onChange={(e) => setVName(e.target.value)} className={box} />
          </div>
          <div>
            <label htmlFor="v-note" className="mb-1.5 block text-sm font-medium text-navy">
              Why: who paid, or the old voucher’s number
            </label>
            <input id="v-note" type="text" required minLength={3} maxLength={300} autoComplete="off" value={vNote} onChange={(e) => setVNote(e.target.value)} className={box} />
          </div>
          <div>
            <label htmlFor="v-count" className="mb-1.5 block text-sm font-medium text-navy">
              How many
            </label>
            <input id="v-count" type="number" inputMode="numeric" min={1} max={10} value={vCount} onChange={(e) => setVCount(Number(e.target.value))} className={box} />
          </div>
          <button type="submit" className="pill-solid disabled:opacity-50" disabled={pending}>
            {busy === 'issue' ? 'Issuing…' : 'Issue'}
          </button>
        </form>
      </section>
    </div>
  );
}

function SessionRow({ s, small, pending, run }: { s: Session; small: string; pending: boolean; run: (key: string, job: () => Promise<Outcome>) => void }) {
  const taken = s.flyers.length + s.held;
  return (
    <li className="px-5 py-4">
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-navy">
            {day(s.day)} · {s.session === 'morning' ? 'Morning' : 'Afternoon'}
          </span>
          <span className="text-sm text-ink">
            {taken} of {s.capacity} places taken
            {s.held > 0 && ` (${s.held} being paid for)`}
          </span>
          {s.status === 'closed' && <Badge tone="archive">Closed to new bookings</Badge>}
          {s.status === 'weather' && <Badge tone="warn">Cancelled</Badge>}
        </p>
        {s.status !== 'weather' && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={small} disabled={pending} onClick={() => run(`c${s.id}`, () => setSession(s.id, { status: s.status === 'open' ? 'closed' : 'open' }))}>
              {s.status === 'open' ? 'Close to new bookings' : 'Open again'}
              <span className="sr-only">
                : {day(s.day)} {s.session}
              </span>
            </button>
            <button
              type="button"
              className={`${small} !text-bad hover:!border-bad`}
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Cancel ${day(s.day)} ${s.session}? Everybody booked gets their flight back to book again, and is emailed if email is set up.`)) run(`w${s.id}`, () => cancelSession(s.id));
              }}
            >
              Cancel for weather
              <span className="sr-only">
                : {day(s.day)} {s.session}
              </span>
            </button>
          </div>
        )}
      </div>
      {s.flyers.length > 0 && (
        <details className="mt-2">
          <summary className="tap cursor-pointer text-sm font-medium text-skyDark underline underline-offset-4">
            Who is booked ({s.flyers.length})
            <span className="sr-only">
              {' '}
              on {day(s.day)} {s.session}
            </span>
          </summary>
          <ul className="mt-2 divide-y divide-skyLine">
            {s.flyers.map((f) => (
              <li key={f.code} className="grid gap-x-6 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-semibold text-navy">{f.name || 'No name given'}</span>
                    {f.status === 'flown' && <Badge tone="live">Flown</Badge>}
                    {f.demo && <Badge tone="warn">Test</Badge>}
                  </p>
                  <p className="flex flex-wrap gap-x-4 text-sm text-ink">
                    {f.phone && (
                      <a href={`tel:${f.phone.replace(/[^0-9+]/g, '')}`} className="link whitespace-nowrap font-semibold">
                        {f.phone}
                      </a>
                    )}
                    {f.email && <span className="break-all">{f.email}</span>}
                  </p>
                  <p className="text-xs text-slate2">
                    {f.orderRef ? `Order ${f.orderRef}` : 'Issued by hand'} · code ends {f.code.slice(-5)}
                    {f.changes > 0 && ` · date changed ${f.changes} ${f.changes === 1 ? 'time' : 'times'}`}
                  </p>
                </div>
                <button type="button" className={small} disabled={pending} onClick={() => run(`f${f.code}`, () => setFlown(f.code, f.status !== 'flown'))}>
                  {f.status === 'flown' ? 'Not flown after all' : 'Mark as flown'}
                  <span className="sr-only">: {f.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}
