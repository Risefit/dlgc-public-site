'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { addStaff, removeStaff, type Outcome, type StaffRow } from '@/app/office/actions';

/**
 * Who can sign in to the office pages: the list, a way to add a colleague,
 * and a way to remove one (which takes away their "office" mark and never
 * deletes the sign-in itself: it may also be their members' portal sign-in). Nobody can remove themselves, so there is always
 * somebody left who can get in.
 */
export default function StaffPanel({ staff }: { staff: StaffRow[] }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [said, setSaid] = useState<Outcome | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(job: () => Promise<Outcome>, after?: () => void) {
    startTransition(async () => {
      let o: Outcome;
      try {
        o = await job();
      } catch {
        o = { ok: false, message: 'That did not go through. Check your connection and try again.' };
      }
      setSaid(o);
      if (o.ok) after?.();
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="staff-h" className="card p-5 lg:p-6">
      <h2 id="staff-h" className="text-2xl">
        Staff sign-ins
      </h2>
      <p className="mt-1 max-w-prose2 text-inkMuted">
        Everybody listed here can see the bookings and customers’ contact details. Keep it short. Removing somebody only stops them opening these pages: it never deletes their sign-in, which may also be their sign-in to the members’ portal.
      </p>

      <ul className="mt-4 divide-y divide-skyLine border-y border-skyLine">
        {staff.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
            <span className="min-w-0 break-all">
              <span className="font-semibold text-navy">{s.email}</span>
              {s.me && <span className="text-inkMuted"> (you)</span>}
              <span className="block text-sm text-inkMuted">
                {s.lastSeen ? `Last signed in ${new Date(s.lastSeen).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Has not signed in yet'}
              </span>
            </span>
            {!s.me &&
              (asking === s.id ? (
                <span className="flex flex-wrap items-center gap-2">
                  <button type="button" disabled={pending} onClick={() => run(() => removeStaff(s.id), () => setAsking(null))} className="tap rounded-lg bg-bad px-4 font-semibold text-white disabled:opacity-60">
                    Yes, remove
                  </button>
                  <button type="button" onClick={() => setAsking(null)} className="tap rounded-lg border border-navy/40 px-4 font-semibold text-navy">
                    Keep
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setAsking(s.id)} className="tap rounded-lg border border-navy/40 px-4 font-semibold text-navy hover:bg-sky50">
                  Remove<span className="sr-only"> {s.email}</span>
                </button>
              ))}
          </li>
        ))}
      </ul>

      <form
        className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => addStaff({ email, password }),
            () => {
              setEmail('');
              setPassword('');
            },
          );
        }}
      >
        <div>
          <label htmlFor="staff-email" className="block font-semibold text-navy">
            Add a colleague: email address
          </label>
          <input id="staff-email" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 block min-h-[48px] w-full rounded-lg border border-slate-400 bg-white px-3 text-ink" />
        </div>
        <div>
          <label htmlFor="staff-password" className="block font-semibold text-navy">
            A first password <span className="font-normal text-inkMuted">(12 characters or more; leave empty if they already sign in to the members’ portal)</span>
          </label>
          <input id="staff-password" type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 block min-h-[48px] w-full rounded-lg border border-slate-400 bg-white px-3 font-mono text-ink" />
        </div>
        <button type="submit" disabled={pending} className="pill-solid justify-center disabled:opacity-60">
          Add
        </button>
      </form>
      <p className="mt-2 max-w-prose2 text-sm text-inkMuted">
        Somebody who already signs in to the members’ portal uses that same email address and password here, so no password is needed for them. For anybody else you choose a first password and tell them yourself: it is not emailed and is not shown again.
      </p>
      <div aria-live="polite" className="mt-3">
        {said && (
          <p role={said.ok ? 'status' : 'alert'} className={`rounded-lg border px-3 py-2 ${said.ok ? 'border-good bg-goodTint text-good' : 'border-bad bg-badTint text-bad'}`}>
            {said.message}
          </p>
        )}
      </div>
    </section>
  );
}
