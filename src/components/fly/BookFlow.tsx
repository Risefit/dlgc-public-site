'use client';

import { useMemo, useState, useTransition } from 'react';
import { bookVoucher, startDatedOrder } from '@/app/(site)/actions';

/**
 * CHOOSE A DATE — the calendar, and the few things the club needs to know.
 * One page, top to bottom, no account and no second screen until payment.
 *
 * It is used three ways:
 *   buy      pick a date, say who is flying, pay            (/book)
 *   voucher  pick a date for a voucher already paid for      (/redeem)
 *   move     pick a different date for an existing booking   (/redeem)
 *
 * WHAT IT ASKS FOR IS KEPT SHORT ON PURPOSE. Every extra box loses buyers, so
 * there is no address, no account and no password. The mobile number is
 * optional and says why it is asked for.
 *
 * THE CALENDAR ALSO MARKS THE COURSES: a small "C" on each day of a five-day
 * residential course, an "S" on each day of Solo in Summer. They are shown so
 * a visitor sees the whole of what the club offers on one calendar. Pressing
 * a marked day shows the course, the places left on it, and a button to its
 * own booking page, where the deposit is paid.
 *
 * "3 places left" is the real number, handed down by the server. The server
 * decides again when the button is pressed: if the last place went while
 * somebody was typing, they are told and nothing is charged.
 *
 * Everything it shows is handed to it by the page. It imports nothing from
 * the site's content.
 */

export type Opening = { id: number; day: string; session: string; left: number };
/**
 * A course on its dates, to mark on the calendar: the letter, what to call
 * it, where it is booked, and how it stands. `left` is null when nobody is
 * counting places yet (the site has no database).
 */
export type CourseWeek = { key: string; start: string; end: string; label: string; name: string; mark: string; href: string; about: string; price: string; deposit: string; left: number | null; waiting: number; canBook: boolean };
type Limit = { id: string; label: string; hint: string };

const pad = (n: number) => String(n).padStart(2, '0');
const monthOf = (day: string) => day.slice(0, 7);
const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const monthName = (m: string) => new Date(`${m}-01T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const box = 'w-full rounded-lg border-2 border-skyLine bg-white px-4 py-3 text-ink focus:border-sky focus:outline-none';
const label = 'mb-1.5 block font-medium text-navy';

export default function BookFlow({
  mode,
  openings,
  sessions,
  limits,
  product,
  code,
  current,
  test,
  termsUrl,
  officeTel,
  courses = [],
  offline = false,
  today,
  startMonth,
}: {
  mode: 'buy' | 'voucher' | 'move';
  openings: Opening[];
  /** session id → what to call it */
  sessions: Record<string, string>;
  limits: Limit[];
  product: { id: string; name: string; pricePence: number; max: number };
  /** the voucher being booked or moved */
  code?: string;
  /** the session a booking is in now (move) */
  current?: number | null;
  /** true while payments are in test mode */
  test: boolean;
  termsUrl: string;
  officeTel: string;
  /** true until the site has its database: the calendar shows when the club flies, and nothing can be booked online */
  offline?: boolean;
  /** the courses to mark on the calendar (buying only) */
  courses?: CourseWeek[];
  /** today at the club, YYYY-MM-DD: the calendar starts at this month */
  today?: string;
  /** a month to open on, YYYY-MM (from a link such as "see the course weeks") */
  startMonth?: string;
}) {
  // Every month from this one to the last with anything in it, so the arrows
  // walk through a real calendar and nothing is skipped.
  const months = useMemo(() => {
    const have = [...openings.map((o) => monthOf(o.day)), ...courses.flatMap((c) => [monthOf(c.start), monthOf(c.end)])].sort();
    if (have.length === 0) return [];
    const first = today && monthOf(today) < have[0] ? monthOf(today) : have[0];
    const out: string[] = [];
    let [y, m] = first.split('-').map(Number);
    for (let i = 0; i < 24; i++) {
      const k = `${y}-${pad(m)}`;
      out.push(k);
      if (k >= have[have.length - 1]) break;
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    return out;
  }, [openings, courses, today]);
  const firstWithRoom = openings.find((o) => o.left > 0);
  const [month, setMonth] = useState(startMonth && months.includes(startMonth) ? startMonth : firstWithRoom ? monthOf(firstWithRoom.day) : months[0] ?? '');
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [flyers, setFlyers] = useState<string[]>(['']);
  const [ticked, setTicked] = useState<string[]>([]);
  const [buyerName, setBuyerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [leaving, setLeaving] = useState(false);

  const byDay = useMemo(() => {
    const m = new Map<string, Opening[]>();
    for (const o of openings) m.set(o.day, [...(m.get(o.day) ?? []), o]);
    return m;
  }, [openings]);
  const coursesOn = (d: string) => courses.filter((c) => d >= c.start && d <= c.end);
  const marksUsed = [...new Map(courses.map((c) => [c.mark, c.name])).entries()];
  const upcomingCourses = courses.filter((c) => !today || c.end >= today);
  const chosen = openings.find((o) => o.id === slot) ?? null;
  const most = Math.max(1, Math.min(product.max, chosen?.left ?? product.max));
  const pounds = (p: number) => (p % 100 === 0 ? `£${p / 100}` : `£${(p / 100).toFixed(2)}`);

  // The month as a grid, Monday first.
  const cells = useMemo(() => {
    if (!month) return [];
    const [y, m] = month.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1));
    const lead = (first.getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return [...Array.from({ length: lead }, () => null), ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`)];
  }, [month]);

  function setCount(n: number) {
    const q = Math.max(1, Math.min(most, n));
    setQuantity(q);
    setFlyers((f) => Array.from({ length: q }, (_, i) => f[i] ?? ''));
  }
  function pickSlot(o: Opening) {
    setSlot(o.id);
    setProblem(null);
    if (quantity > o.left) setCount(o.left);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setProblem(null);
    if (offline) return setProblem('Online booking is not switched on yet.');
    if (!slot) return setProblem('Please choose a date and a session first.');
    startTransition(async () => {
      let r;
      try {
        r =
          mode === 'buy'
            ? await startDatedOrder({ product: product.id, quantity, slotId: slot, flyers, eligible: ticked, buyerName, email, phone, website })
            : await bookVoucher({ code, slotId: slot, flyer: flyers[0], eligible: ticked, email, phone });
      } catch {
        r = { ok: false as const, message: 'That did not go through. Check your connection and try again. Nothing has been charged.' };
      }
      if (r.ok) {
        setLeaving(true);
        window.location.assign(r.go);
      } else {
        setProblem(r.message);
        document.getElementById('book-problem')?.scrollIntoView({ block: 'center' });
      }
    });
  }

  if (openings.length === 0 && (mode !== 'buy' || courses.length === 0)) {
    return (
      <div className="card border-l-4 border-warn p-6">
        <h2 className="text-2xl">No dates are open online just now</h2>
        <p className="mt-2 max-w-prose2 text-ink">
          Flight experiences run from March until October, and new sessions are added through the season. To book by
          telephone, ring the office on{' '}
          <a href={`tel:${officeTel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
            {officeTel}
          </a>
          {mode === 'buy' && (
            <>
              , or{' '}
              <a href="/gift" className="link">
                buy a voucher now
              </a>{' '}
              and choose the date later
            </>
          )}
          .
        </p>
      </div>
    );
  }

  const busy = pending || leaving;
  const total = product.pricePence * quantity;
  const step = (n: number, title: string) => (
    <h2 className="flex items-center gap-3 text-2xl">
      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-base font-semibold text-white">
        {n}
      </span>
      {title}
    </h2>
  );

  const noFlights = (
    <div className="card border-l-4 border-warn p-5">
      <h2 className="text-xl">No flight dates are open online just now</h2>
      <p className="mt-1 max-w-prose2 text-ink">
        Flight experiences run from March until October, and new sessions are added through the season. To book by
        telephone, ring the office on{' '}
        <a href={`tel:${officeTel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
          {officeTel}
        </a>
        , or{' '}
        <a href="/gift" className="link">
          buy a voucher now
        </a>{' '}
        and choose the date later.
      </p>
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      {openings.length === 0 && noFlights}
      {offline && (
        <div className="card border-l-4 border-warn p-5" id="book-offline">
          <h2 className="text-xl">Online booking is not switched on yet</h2>
          <p className="mt-1 max-w-prose2 text-ink">It will be here shortly. Until then the calendar shows the days and times we fly visitors, and the courses.</p>
        </div>
      )}
      {/* ── 1. The date ─────────────────────────────────────────────────── */}
      <section aria-labelledby="date-h" className="card p-5 sm:p-6">
        <div id="date-h">{step(1, mode === 'move' ? 'Choose your new date' : 'Choose your date')}</div>
        <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[23rem] lg:mx-0">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            className="tap rounded-lg border-2 border-skyLine px-4 font-semibold text-navy disabled:opacity-40"
            disabled={months.indexOf(month) <= 0}
            onClick={() => setMonth(months[months.indexOf(month) - 1])}
          >
            <span aria-hidden="true">←</span>
            <span className="sr-only">Earlier month</span>
          </button>
          <p className="text-lg font-semibold text-navy" aria-live="polite">
            {monthName(month)}
          </p>
          <button
            type="button"
            className="tap rounded-lg border-2 border-skyLine px-4 font-semibold text-navy disabled:opacity-40"
            disabled={months.indexOf(month) >= months.length - 1}
            onClick={() => setMonth(months[months.indexOf(month) + 1])}
          >
            <span aria-hidden="true">→</span>
            <span className="sr-only">Later month</span>
          </button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-sm font-medium text-slate2" aria-hidden="true">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <span key={`x${i}`} />;
            const here = byDay.get(d) ?? [];
            const room = here.reduce((n, o) => n + o.left, 0);
            const n = Number(d.slice(8));
            const on = coursesOn(d);
            const course = on.length > 0;
            const courseWords = on.map((c) => c.name).join(' and ');
            // A letter for each course on the day: the first top right, a second bottom right.
            const mark = on.map((c, k) => (
              <span
                key={c.key}
                aria-hidden="true"
                className={`absolute -right-1 grid h-4 w-4 place-items-center rounded-full text-[0.625rem] font-bold leading-none text-white ring-2 ring-white ${k === 0 ? '-top-1' : '-bottom-1'} ${c.mark === 'S' ? 'bg-navy' : 'bg-sky'}`}
              >
                {c.mark}
              </span>
            ));
            const picked = day === d;
            if (here.length === 0) {
              if (!course) {
                return (
                  <span key={d} className="grid aspect-square place-items-center rounded-lg text-slate2/60">
                    {n}
                  </span>
                );
              }
              // A course day with no flights: pressing it says how a course is reserved.
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={picked}
                  aria-label={`${longDay(d)}: ${courseWords}`}
                  onClick={() => {
                    setDay(d);
                    setSlot(null);
                    setProblem(null);
                  }}
                  className={`relative grid aspect-square min-h-[44px] place-items-center rounded-lg border-2 font-semibold transition-colors ${
                    picked ? 'border-navy bg-navy text-white' : 'border-sky/50 bg-skyTint text-navy hover:border-sky'
                  }`}
                >
                  {n}
                  {mark}
                </button>
              );
            }
            return (
              <button
                key={d}
                type="button"
                disabled={room === 0 && !course}
                aria-pressed={picked}
                aria-label={`${longDay(d)}: ${offline ? 'flights run' : room === 0 ? 'flights full' : `${room} flight ${room === 1 ? 'place' : 'places'} left`}${course ? `; ${courseWords}` : ''}`}
                onClick={() => {
                  setDay(d);
                  setSlot(null);
                  const only = here.filter((o) => o.left > 0);
                  if (only.length === 1 && !offline) pickSlot(only[0]);
                }}
                className={`relative grid aspect-square min-h-[44px] place-items-center rounded-lg border-2 font-semibold transition-colors ${
                  picked
                    ? 'border-navy bg-navy text-white'
                    : room === 0
                      ? 'border-transparent bg-sunken text-slate2 line-through'
                      : 'border-good/50 bg-goodTint text-navy hover:border-good'
                }`}
              >
                {n}
                {mark}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-inkMuted">
          {offline ? 'Days in green are days we fly visitors.' : 'Days in green have flights with places. Days struck through are full.'}
          {marksUsed.map(([m, name]) => (
            <span key={m}>
              {' '}
              <span aria-hidden="true" className={`inline-grid h-4 w-4 place-items-center rounded-full align-[-0.1em] text-[0.625rem] font-bold leading-none text-white ${m === 'S' ? 'bg-navy' : 'bg-sky'}`}>
                {m}
              </span>
              <span className="sr-only">{m}</span> marks the days of {name === 'Solo in Summer' ? name : `a ${name.toLowerCase()}`}.
            </span>
          ))}
        </p>
        {upcomingCourses.length > 0 && (
          <div className="mt-3">
            <p className="text-sm font-semibold text-navy" id="course-jump">
              Courses
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-2" aria-labelledby="course-jump">
              {upcomingCourses.map((c) => (
                <li key={c.key}>
                  <button
                    type="button"
                    className="tap gap-2 rounded-full border-2 border-sky/50 bg-skyTint px-3.5 text-left text-sm font-semibold text-navy hover:border-sky"
                    onClick={() => {
                      setMonth(monthOf(c.start));
                      setDay(c.start);
                      setSlot(null);
                      setProblem(null);
                    }}
                  >
                    <span aria-hidden="true" className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[0.625rem] font-bold leading-none text-white ${c.mark === 'S' ? 'bg-navy' : 'bg-sky'}`}>
                      {c.mark}
                    </span>
                    <span>
                      <span className="sr-only">{c.name}: </span>
                      {c.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        </div>

        <div aria-live="polite">
        {!day && (
          <p className="rounded-card bg-sunken px-4 py-4 text-ink">
            {openings.length > 0 ? 'Pick a green day to see the morning and afternoon sessions.' : 'Pick a marked day to see what is on.'}
            {firstWithRoom && !offline && (
              <>
                {' '}
                The next with places is{' '}
                <button
                  type="button"
                  className="tap link font-semibold"
                  onClick={() => {
                    setMonth(monthOf(firstWithRoom.day));
                    setDay(firstWithRoom.day);
                    const only = (byDay.get(firstWithRoom.day) ?? []).filter((o) => o.left > 0);
                    if (only.length === 1) pickSlot(only[0]);
                  }}
                >
                  {longDay(firstWithRoom.day)}
                </button>
                .
              </>
            )}
          </p>
        )}
        {day && (
          <div>
            <p className="text-lg font-semibold text-navy">{longDay(day)}</p>
            {(byDay.get(day) ?? []).length > 0 && (
            <>
            <div role="group" aria-label="Session" className="mt-3 grid gap-3">
              {(byDay.get(day) ?? []).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  disabled={offline || o.left === 0 || o.id === current}
                  aria-pressed={slot === o.id}
                  onClick={() => pickSlot(o)}
                  className={`tap w-full justify-between gap-3 rounded-card border-2 px-4 py-3 text-left transition-colors disabled:opacity-55 ${
                    slot === o.id ? 'border-navy bg-navy text-white' : 'border-skyLine bg-white text-navy hover:border-sky'
                  }`}
                >
                  <span className="text-lg font-semibold">{sessions[o.session] ?? o.session}</span>
                  <span className="text-sm">
                    {offline ? 'Not open online yet' : o.id === current ? 'Your booking now' : o.left === 0 ? 'Full' : `${o.left} ${o.left === 1 ? 'place' : 'places'} left`}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-inkMuted">The time is when the session starts.</p>
            </>
            )}
            {coursesOn(day).map((c) => (
              <div key={c.key} className="mt-4 rounded-card border-2 border-sky/50 bg-skyTint p-4" data-course={c.start} data-course-key={c.key}>
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-slate2">{c.name}</p>
                <p className="mt-1 text-lg font-semibold text-navy">{c.label}</p>
                <p className="mt-1 text-ink">
                  {c.price} per person. A deposit of {c.deposit} books a place.
                </p>
                {c.left !== null && (
                  <p className={`mt-1 font-medium ${c.canBook ? 'text-good' : 'text-warn'}`}>
                    {c.canBook ? `${c.left} ${c.left === 1 ? 'place' : 'places'} left` : c.waiting > 0 ? `Full · ${c.waiting} on the waiting list` : c.left > 0 ? 'Waiting list' : 'Full'}
                  </p>
                )}
                <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <a href={c.href} className="pill-solid">
                    {c.left !== null && !c.canBook ? 'Join the waiting list' : 'Book a place'}
                    <span className="sr-only">: {c.name}, {c.label}</span>
                  </a>
                  <a href={c.about} className="tap link font-semibold">
                    About {c.name === 'Solo in Summer' ? c.name : `the ${c.name.toLowerCase()}`}
                  </a>
                </p>
              </div>
            ))}
          </div>
        )}
        </div>
        </div>
      </section>

      {/* ── 2. Who is flying ────────────────────────────────────────────── */}
      {mode !== 'move' && !offline && (
        <section aria-labelledby="who-h" className="card p-5 sm:p-6">
          <div id="who-h">{step(2, 'Who is flying')}</div>
          {mode === 'buy' && product.max > 1 && (
            <div className="mt-5">
              <p className={label} id="count-label">
                How many people
              </p>
              <div className="flex items-center gap-3" role="group" aria-labelledby="count-label">
                <button type="button" className="tap w-12 justify-center rounded-lg border-2 border-skyLine text-xl font-semibold text-navy disabled:opacity-40" disabled={quantity <= 1} onClick={() => setCount(quantity - 1)}>
                  <span aria-hidden="true">−</span>
                  <span className="sr-only">One fewer</span>
                </button>
                <output className="w-10 text-center text-2xl font-semibold text-navy" aria-live="polite">
                  {quantity}
                </output>
                <button type="button" className="tap w-12 justify-center rounded-lg border-2 border-skyLine text-xl font-semibold text-navy disabled:opacity-40" disabled={quantity >= most} onClick={() => setCount(quantity + 1)}>
                  <span aria-hidden="true">+</span>
                  <span className="sr-only">One more</span>
                </button>
                <span className="text-sm text-inkMuted">Each person flies separately with an instructor.</span>
              </div>
            </div>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {flyers.map((f, i) => (
              <div key={i}>
                <label htmlFor={`flyer-${i}`} className={label}>
                  {flyers.length === 1 ? 'Name of the person flying' : `Person ${i + 1}`}
                </label>
                <input
                  id={`flyer-${i}`}
                  type="text"
                  autoComplete={i === 0 ? 'name' : 'off'}
                  maxLength={120}
                  value={f}
                  onChange={(e) => setFlyers((all) => all.map((x, n) => (n === i ? e.target.value : x)))}
                  className={box}
                />
              </div>
            ))}
          </div>
          <fieldset className="mt-6">
            <legend className="font-medium text-navy">{quantity === 1 ? 'The person flying is:' : 'Everybody flying is:'}</legend>
            <div className="mt-2 space-y-1">
              {limits.map((l) => (
                <label key={l.id} htmlFor={`limit-${l.id}`} className="tap w-full cursor-pointer items-start gap-3 py-1.5 text-ink">
                  <input
                    id={`limit-${l.id}`}
                    type="checkbox"
                    checked={ticked.includes(l.id)}
                    onChange={() => setTicked((t) => (t.includes(l.id) ? t.filter((x) => x !== l.id) : [...t, l.id]))}
                    className="mt-0.5 h-6 w-6 shrink-0 rounded border-2 border-skyLine text-navy focus:ring-sky"
                  />
                  <span>
                    {l.label}
                    {l.hint && <span className="block text-sm text-inkMuted">{l.hint}</span>}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-inkMuted">
              Somebody who does not meet these on the day cannot fly and cannot be refunded. Not sure? Ring{' '}
              <a href={`tel:${officeTel.replace(/\s/g, '')}`} className="link whitespace-nowrap">
                {officeTel}
              </a>{' '}
              first.
            </p>
          </fieldset>
        </section>
      )}

      {/* ── 3. Where to send the confirmation ───────────────────────────── */}
      {mode !== 'move' && !offline && (
        <section aria-labelledby="you-h" className="card p-5 sm:p-6">
          <div id="you-h">{step(3, 'Your details')}</div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {mode === 'buy' && (
              <div className="sm:col-span-2">
                <label htmlFor="buyer-name" className={label}>
                  Your name
                </label>
                <input id="buyer-name" type="text" autoComplete="name" maxLength={120} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className={box} />
              </div>
            )}
            <div>
              <label htmlFor="buyer-email" className={label}>
                Email address
              </label>
              <input id="buyer-email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="buyer-email-hint" className={box} />
              <p id="buyer-email-hint" className="mt-1.5 text-sm text-slate2">
                Your confirmation goes here.
              </p>
            </div>
            <div>
              <label htmlFor="buyer-phone" className={label}>
                Mobile number <span className="font-normal text-slate2">(optional)</span>
              </label>
              <input id="buyer-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} aria-describedby="buyer-phone-hint" className={box} />
              <p id="buyer-phone-hint" className="mt-1.5 text-sm text-slate2">
                Only so we can ring you if the weather turns.
              </p>
            </div>
            {/* Not for people. A robot fills it in and is turned away. */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input id="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
          </div>
        </section>
      )}

      {/* ── Pay, or confirm ─────────────────────────────────────────────── */}
      <section aria-label="Summary" hidden={offline} className="card-panel p-5 sm:p-6">
        <div id="book-problem" aria-live="assertive">
          {problem && (
            <p role="alert" className="mb-4 rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">
              {problem}
            </p>
          )}
        </div>
        <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt className="text-inkMuted">Flight</dt>
          <dd className="font-semibold text-navy">
            {product.name}
            {mode === 'buy' && quantity > 1 ? ` × ${quantity}` : ''}
          </dd>
          <dt className="text-inkMuted">When</dt>
          <dd className="font-semibold text-navy">{chosen ? `${longDay(chosen.day)}, ${(sessions[chosen.session] ?? chosen.session).toLowerCase()}` : 'Choose a date above'}</dd>
          {mode === 'buy' && (
            <>
              <dt className="text-inkMuted">Total</dt>
              <dd className="font-semibold text-navy">
                <span className="text-2xl">{pounds(total)}</span> <span className="font-normal text-inkMuted">nothing more to pay</span>
              </dd>
            </>
          )}
        </dl>
        <button type="submit" className="pill-solid mt-5 w-full justify-center !py-4 text-lg disabled:opacity-60 sm:w-auto sm:px-10" disabled={busy}>
          {busy
            ? mode === 'buy'
              ? 'Taking you to payment…'
              : 'Booking…'
            : mode === 'buy'
              ? test
                ? `Continue to test payment · ${pounds(total)}`
                : `Pay ${pounds(total)} securely`
              : mode === 'voucher'
                ? 'Confirm my flight'
                : 'Move my flight'}
        </button>
        {mode === 'buy' && (
          <p className="mt-3 text-sm text-inkMuted">
            Pay by card, Apple Pay or Google Pay on the next screen. Payment is handled by Stripe; the club never sees your
            card. Your place is held for 30 minutes while you pay.
          </p>
        )}
        <p className="mt-2 text-sm text-inkMuted">
          If the weather stops us flying, you choose another date online, free. By booking you accept the{' '}
          <a href={termsUrl} target="_blank" rel="noopener noreferrer" className="link">
            flight experience terms<span className="sr-only"> (PDF, opens in a new tab)</span>
          </a>
          .
        </p>
      </section>
    </form>
  );
}
