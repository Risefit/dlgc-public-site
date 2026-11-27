'use client';

import { useState, useTransition } from 'react';
import { sendMembershipApplication } from '@/app/(site)/actions';

/**
 * THE MEMBERSHIP APPLICATION, to fill in on the website. It asks what the
 * club's paper form asks, in the same order, and nothing more. The questions
 * and declarations are handed to it by the page (src/content/membership-form.ts).
 *
 * Only what the paper form needs is required: who you are, how to reach you,
 * an emergency contact, the membership type and the declarations. The flying
 * experience and "can you help" parts are there for those they apply to.
 *
 * An applicant under 18 is shown the parent or guardian's consent. The server
 * works the age out again from the date of birth and insists on it.
 */

const box = 'w-full rounded-lg border-2 border-skyLine bg-white px-4 py-3 text-ink focus:border-sky focus:outline-none';
const label = 'mb-1.5 block font-medium text-navy';
const opt = <span className="font-normal text-inkMuted"> (optional)</span>;

type Props = {
  types: string[];
  reduced: string[];
  declarations: string[];
  medical: { id: string; text: string }[];
  solo: string;
  guardian: string;
  notes: string[];
  dataNote: string;
  canYouHelp: string;
  heardHint: string;
  officeTel: string;
  feesUrl: string;
};

const START = {
  title: '',
  surname: '',
  initials: '',
  forename: '',
  dob: '',
  occupation: '',
  address: '',
  postcode: '',
  email: '',
  mobile: '',
  homePhone: '',
  workPhone: '',
  emergencyName: '',
  emergencyPhone: '',
  emergencyAddress: '',
  membershipType: '',
  reducedFee: 'None',
  medical: '',
  soloHeld: '',
  signed: '',
  guardianName: '',
  certificates: '',
  types: '',
  hours: '',
  launches: '',
  powerHours: '',
  sites: '',
  lastGliding: '',
  instructor: '',
  help: '',
  firstAid: '',
  heard: '',
  website: '',
};
type Key = keyof typeof START;

const ageOn = (dob: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const b = new Date(`${dob}T12:00:00Z`);
  const t = new Date();
  if (Number.isNaN(b.getTime())) return null;
  let a = t.getUTCFullYear() - b.getUTCFullYear();
  if (t.getUTCMonth() < b.getUTCMonth() || (t.getUTCMonth() === b.getUTCMonth() && t.getUTCDate() < b.getUTCDate())) a -= 1;
  return a;
};

export default function MembershipForm(p: Props) {
  const [v, setV] = useState(START);
  const [agreed, setAgreed] = useState<number[]>([]);
  const [soloUnderstood, setSoloUnderstood] = useState(false);
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const set = (k: Key) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV((o) => ({ ...o, [k]: e.target.value }));
  const age = ageOn(v.dob);
  const minor = age !== null && age < 18;

  const text = (k: Key, name: string, extra: { type?: string; auto?: string; mode?: 'text' | 'email' | 'tel' | 'numeric'; max?: number; optional?: boolean; hint?: string } = {}) => (
    <div>
      <label htmlFor={`m-${k}`} className={label}>
        {name}
        {extra.optional && opt}
      </label>
      <input id={`m-${k}`} type={extra.type ?? 'text'} className={box} autoComplete={extra.auto ?? 'off'} inputMode={extra.mode} value={v[k]} onChange={set(k)} maxLength={extra.max ?? 120} aria-describedby={extra.hint ? `m-${k}-hint` : undefined} />
      {extra.hint && (
        <p id={`m-${k}-hint`} className="mt-1 text-sm text-inkMuted">
          {extra.hint}
        </p>
      )}
    </div>
  );
  const choice = (k: Key, legend: string, options: string[]) => (
    <fieldset>
      <legend className={label}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className={`tap cursor-pointer gap-2.5 rounded-lg border-2 px-3.5 py-2 ${v[k] === o ? 'border-navy bg-skyTint' : 'border-skyLine bg-white'}`}>
            <input type="radio" name={`m-${k}`} value={o} checked={v[k] === o} onChange={set(k)} className="h-5 w-5 shrink-0 accent-navy" />
            <span className="font-medium text-navy">{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  const yesNo = (k: Key, legend: string) => (
    <fieldset>
      <legend className={label}>{legend}</legend>
      <div className="flex gap-2">
        {[
          ['yes', 'Yes'],
          ['no', 'No'],
        ].map(([val, name]) => (
          <label key={val} className={`tap cursor-pointer gap-2.5 rounded-lg border-2 px-4 py-2 ${v[k] === val ? 'border-navy bg-skyTint' : 'border-skyLine bg-white'}`}>
            <input type="radio" name={`m-${k}`} value={val} checked={v[k] === val} onChange={set(k)} className="h-5 w-5 shrink-0 accent-navy" />
            <span className="font-medium text-navy">{name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  const part = (n: number, title: string, children: React.ReactNode, note?: string) => (
    <section aria-labelledby={`m-part-${n}`} className="card p-5 sm:p-6">
      <h2 id={`m-part-${n}`} className="flex items-center gap-3 text-2xl">
        <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-base font-semibold text-white">
          {n}
        </span>
        {title}
      </h2>
      {note && <p className="mt-2 max-w-prose2 text-inkMuted">{note}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );

  if (sent) {
    return (
      <div role="status" className="card-panel border-l-4 border-good p-6" id="m-done">
        <h2 className="display text-3xl">
          Thank you, {v.forename}. <em>Your application is in.</em>
        </h2>
        <p className="mt-3 max-w-prose2 text-ink">
          It has reached the club office. Somebody will be in touch to tell you the fee and how to pay it, and what happens next. Nothing has been charged.
        </p>
        <p className="mt-2 max-w-prose2 text-ink">
          If you said you would send a statement from your GP, post it to DLGC, Camphill, Great Hucklow, Buxton, SK17 8RQ. Questions: ring{' '}
          <a href={`tel:${p.officeTel.replace(/\s/g, '')}`} className="link whitespace-nowrap font-semibold">
            {p.officeTel}
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setProblem(null);
        startTransition(async () => {
          let r;
          try {
            r = await sendMembershipApplication({ ...v, agreed, soloUnderstood, guardianConsent });
          } catch {
            r = { ok: false as const, message: 'That did not go through. Check your connection and try again.' };
          }
          if (r.ok) {
            setSent(true);
            window.scrollTo({ top: 0 });
          } else {
            setProblem(r.message);
            document.getElementById('m-problem')?.scrollIntoView({ block: 'center' });
          }
        });
      }}
    >
      {part(
        1,
        'About you',
        <>
          <div className="grid gap-4 sm:grid-cols-[7rem_minmax(0,1fr)_7rem]">
            {text('title', 'Title', { optional: true, max: 20, auto: 'honorific-prefix' })}
            {text('surname', 'Surname', { auto: 'family-name' })}
            {text('initials', 'Initials', { optional: true, max: 12 })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {text('forename', 'Preferred forename', { auto: 'given-name' })}
            {text('dob', 'Date of birth', { type: 'date', auto: 'bday', max: 10 })}
          </div>
          <div>
            <label htmlFor="m-address" className={label}>
              Address
            </label>
            <textarea id="m-address" className={box} rows={3} autoComplete="street-address" value={v.address} onChange={set('address')} maxLength={400} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {text('postcode', 'Postcode', { auto: 'postal-code', max: 12 })}
            {text('email', 'E-mail', { type: 'email', auto: 'email', mode: 'email', max: 254 })}
            {text('mobile', 'Mobile', { type: 'tel', auto: 'tel', mode: 'tel', max: 40, hint: 'At least one telephone number, please.' })}
            {text('homePhone', 'Home phone', { type: 'tel', mode: 'tel', max: 40, optional: true })}
            {text('workPhone', 'Work phone', { type: 'tel', mode: 'tel', max: 40, optional: true })}
            {text('occupation', 'Occupation', { optional: true, auto: 'organization-title' })}
          </div>
        </>,
      )}

      {part(
        2,
        'Emergency contact',
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {text('emergencyName', 'Name, and their relationship to you')}
            {text('emergencyPhone', 'Phone', { type: 'tel', mode: 'tel', max: 40 })}
          </div>
          {text('emergencyAddress', 'Address, if not the same as yours', { optional: true, max: 400 })}
        </>,
      )}

      {part(
        3,
        'Membership',
        <>
          {choice('membershipType', 'Which flying membership type? (choose one)', p.types)}
          {choice('reducedFee', 'Reduced fee applicable? (choose one)', p.reduced)}
          <p className="text-inkMuted">
            Not sure which?{' '}
            <a href={p.feesUrl} target="_blank" rel="noopener noreferrer" className="link">
              See the membership fees (PDF)<span className="sr-only">, opens in a new tab</span>
            </a>
            , or ring the office on{' '}
            <a href={`tel:${p.officeTel.replace(/\s/g, '')}`} className="link whitespace-nowrap">
              {p.officeTel}
            </a>
            .
          </p>
        </>,
      )}

      {part(
        4,
        'Previous flying experience',
        <>
          {text('certificates', 'Gliding certificates held', { optional: true, max: 300 })}
          {text('types', 'Glider types flown', { optional: true, max: 300 })}
          <div className="grid gap-4 sm:grid-cols-3">
            {text('hours', 'Hours', { optional: true, max: 20, mode: 'numeric' })}
            {text('launches', 'Launches', { optional: true, max: 20, mode: 'numeric' })}
            {text('powerHours', 'Power hours', { optional: true, max: 20, mode: 'numeric' })}
          </div>
          {text('sites', 'Sites flown', { optional: true, max: 300 })}
          <div className="grid gap-4 sm:grid-cols-2">
            {text('lastGliding', 'Last regular gliding (date)', { optional: true, max: 40 })}
            {yesNo('instructor', 'Instructor rating')}
          </div>
        </>,
        'If applicable. Leave it empty if you have not flown before.',
      )}

      {part(
        5,
        'Can you help?',
        <>
          <div>
            <label htmlFor="m-help" className={label}>
              What you can offer{opt}
            </label>
            <textarea id="m-help" className={box} rows={3} value={v.help} onChange={set('help')} maxLength={1500} />
          </div>
          {yesNo('firstAid', 'Have you a First Aid Certificate?')}
          {text('heard', 'How did you hear of us?', { optional: true, max: 300, hint: p.heardHint })}
        </>,
        p.canYouHelp,
      )}

      {part(
        6,
        'Declarations',
        <>
          <ol className="space-y-3">
            {p.declarations.map((d, i) => (
              <li key={i}>
                <label className="flex cursor-pointer gap-3 rounded-lg border-2 border-skyLine bg-white px-4 py-3">
                  <input
                    type="checkbox"
                    id={`m-agree-${i}`}
                    checked={agreed.includes(i)}
                    onChange={(e) => setAgreed((a) => (e.target.checked ? [...a, i] : a.filter((x) => x !== i)))}
                    className="mt-0.5 h-6 w-6 shrink-0 accent-navy"
                  />
                  <span className="text-ink">
                    <span className="font-semibold text-navy">{i + 1}.</span> {d}
                  </span>
                </label>
              </li>
            ))}
          </ol>
          <fieldset>
            <legend className={label}>4. Choose whichever of these two applies to you</legend>
            <div className="space-y-3">
              {p.medical.map((m) => (
                <label key={m.id} className={`flex cursor-pointer gap-3 rounded-lg border-2 px-4 py-3 ${v.medical === m.id ? 'border-navy bg-skyTint' : 'border-skyLine bg-white'}`}>
                  <input type="radio" name="m-medical" id={`m-medical-${m.id}`} value={m.id} checked={v.medical === m.id} onChange={set('medical')} className="mt-0.5 h-6 w-6 shrink-0 accent-navy" />
                  <span className="text-ink">{m.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex cursor-pointer gap-3 rounded-lg border-2 border-skyLine bg-white px-4 py-3">
            <input type="checkbox" id="m-solo" checked={soloUnderstood} onChange={(e) => setSoloUnderstood(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-navy" />
            <span className="text-ink">
              <span className="font-semibold text-navy">5.</span> {p.solo}
            </span>
          </label>
          {yesNo('soloHeld', 'Do you already have that medical declaration?')}
          <div className="rounded-card bg-sunken px-4 py-4">
            <h3 className="text-lg">Notes for applicants for flying membership</h3>
            <div className="mt-2 max-w-prose2 space-y-2 text-ink">
              {p.notes.map((n) => (
                <p key={n.slice(0, 30)}>{n}</p>
              ))}
            </div>
          </div>
        </>,
      )}

      {part(
        7,
        'Sign and send',
        <>
          {text('signed', 'Type your full name to sign', { auto: 'name', hint: 'This stands in for your signature on the paper form. Today’s date is added for you.' })}
          {minor && (
            <fieldset className="rounded-card border-2 border-sky/50 bg-skyTint p-4" id="m-guardian">
              <legend className="px-1 font-semibold text-navy">For applicants under 18: a parent or guardian</legend>
              <label className="flex cursor-pointer gap-3">
                <input type="checkbox" id="m-guardian-consent" checked={guardianConsent} onChange={(e) => setGuardianConsent(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-navy" />
                <span className="text-ink">{p.guardian}</span>
              </label>
              <div className="mt-3">{text('guardianName', 'Parent or guardian’s full name')}</div>
            </fieldset>
          )}
          <p className="max-w-prose2 text-inkMuted">{p.dataNote}</p>
          <p className="max-w-prose2 text-inkMuted">Nothing is paid now. The office will tell you the fee and how to pay it.</p>
          {/* A box people never see. A program filling in every box gives itself away. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} />
            </label>
          </div>
          <div aria-live="polite" id="m-problem">
            {problem && (
              <p role="alert" className="rounded-lg border border-bad bg-badTint px-4 py-3 text-bad">
                {problem}
              </p>
            )}
          </div>
          <button type="submit" disabled={pending} className="pill-solid disabled:opacity-60">
            {pending ? 'Sending…' : 'Send my application'}
          </button>
        </>,
      )}
    </form>
  );
}
