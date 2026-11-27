'use client';

import { useState, useTransition } from 'react';
import { sendCourseEnquiry } from '@/app/(site)/actions';

/**
 * ASK FOR A PLACE ON A COURSE — a short note to the office. It is not a
 * booking and takes no money; the office replies about dates and the deposit.
 * For a course whose dates are fixed, `weeks` lists them to choose from.
 *
 * Everything it shows is handed to it by the page.
 */

const box = 'w-full rounded-lg border-2 border-skyLine bg-white px-4 py-3 text-ink focus:border-sky focus:outline-none';
const label = 'mb-1.5 block font-medium text-navy';

export default function EnquiryForm({ course, courseName, weeks, button, officeTel }: { course: string; courseName: string; weeks: { start: string; label: string }[]; button: string; officeTel: string }) {
  const id = `enq-${course}`;
  const [week, setWeek] = useState(weeks[0]?.start ?? '');
  const [people, setPeople] = useState(1);
  const [under18, setUnder18] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [website, setWebsite] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  if (sent) {
    return (
      <div role="status" className="card border-l-4 border-good p-5" id={`${id}-done`}>
        <p className="text-xl font-semibold text-navy">Thank you, {name.split(' ')[0]}. That has reached the office.</p>
        <p className="mt-1 text-ink">
          Somebody will be in touch about {courseName}. Nothing has been booked or charged. If it is urgent, ring{' '}
          <a href={`tel:${officeTel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
            {officeTel}
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form
      className="card space-y-4 p-5 sm:p-6"
      noValidate
      aria-label={`${button}: ${courseName}`}
      onSubmit={(e) => {
        e.preventDefault();
        setProblem(null);
        startTransition(async () => {
          let r;
          try {
            r = await sendCourseEnquiry({ course, week, people, under18, name, email, phone, note, website });
          } catch {
            r = { ok: false as const, message: 'That did not go through. Check your connection and try again.' };
          }
          if (r.ok) setSent(true);
          else setProblem(r.message);
        });
      }}
    >
      {weeks.length > 0 && (
        <fieldset>
          <legend className={label}>Which week</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {weeks.map((w) => (
              <label key={w.start} className={`tap cursor-pointer gap-2.5 rounded-lg border-2 px-3 py-2 ${week === w.start ? 'border-navy bg-skyTint' : 'border-skyLine bg-white'}`}>
                <input type="radio" name={`${id}-week`} value={w.start} checked={week === w.start} onChange={() => setWeek(w.start)} className="h-5 w-5 shrink-0 accent-navy" />
                <span className="font-medium text-navy">{w.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className={label}>
            Your name
          </label>
          <input id={`${id}-name`} className={box} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={label}>
            Email address
          </label>
          <input id={`${id}-email`} type="email" className={box} autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={label}>
            Telephone <span className="font-normal text-inkMuted">(optional)</span>
          </label>
          <input id={`${id}-phone`} type="tel" className={box} autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} />
        </div>
        <div>
          <label htmlFor={`${id}-people`} className={label}>
            How many places
          </label>
          <select id={`${id}-people`} className={box} value={people} onChange={(e) => setPeople(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="tap cursor-pointer gap-3">
        <input type="checkbox" checked={under18} onChange={(e) => setUnder18(e.target.checked)} className="h-6 w-6 shrink-0 accent-navy" />
        <span className="text-ink">Somebody coming is under 18</span>
      </label>
      <div>
        <label htmlFor={`${id}-note`} className={label}>
          Anything we should know <span className="font-normal text-inkMuted">(optional)</span>
        </label>
        <textarea id={`${id}-note`} className={box} rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
      </div>
      {/* A box people never see. A program filling in every box gives itself away. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>
      <div aria-live="polite" id={`${id}-problem`}>
        {problem && (
          <p role="alert" className="rounded-lg border border-bad bg-badTint px-4 py-3 text-bad">
            {problem}
          </p>
        )}
      </div>
      <button type="submit" disabled={pending} className="pill-solid disabled:opacity-60">
        {pending ? 'Sending…' : button}
      </button>
      <p className="text-sm text-inkMuted">This is a message to the club office, not a booking. Nothing is charged.</p>
    </form>
  );
}
