'use client';

import { useState, useTransition } from 'react';
import { leaveWaitingList, payOfferedPlace } from '@/app/(site)/course-actions';

/**
 * The buttons on one person's place: pay the deposit for a place that has
 * been offered, and come off the waiting list (or turn the offer down).
 * Leaving asks "are you sure" with a second press, because it cannot be undone.
 */
export default function PlaceActions({ token, offered, payLabel }: { token: string; offered: boolean; payLabel: string }) {
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const busy = pending || leaving;

  function run(job: () => Promise<{ ok: true; go: string } | { ok: false; message: string }>) {
    setProblem(null);
    startTransition(async () => {
      let r;
      try {
        r = await job();
      } catch {
        r = { ok: false as const, message: 'That did not go through. Check your connection and try again.' };
      }
      if (r.ok) {
        setLeaving(true);
        window.location.assign(r.go);
      } else setProblem(r.message);
    });
  }

  return (
    <div>
      {problem && (
        <p role="alert" className="mb-4 rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {offered && (
          <button type="button" disabled={busy} className="pill-solid justify-center !py-4 text-lg disabled:opacity-60" id="place-pay" onClick={() => run(() => payOfferedPlace(token))}>
            {busy ? 'One moment…' : payLabel}
          </button>
        )}
        {asking ? (
          <>
            <button type="button" disabled={busy} className="tap rounded-lg bg-bad px-4 font-semibold text-white disabled:opacity-60" id="place-leave-yes" onClick={() => run(() => leaveWaitingList(token))}>
              {offered ? 'Yes, I do not want the place' : 'Yes, take me off the list'}
            </button>
            <button type="button" className="tap rounded-lg border border-navy/40 px-4 font-semibold text-navy" onClick={() => setAsking(false)}>
              No, keep it
            </button>
          </>
        ) : (
          <button type="button" disabled={busy} className="tap rounded-lg border border-bad/60 px-4 font-semibold text-bad hover:bg-badTint disabled:opacity-60" id="place-leave" onClick={() => setAsking(true)}>
            {offered ? 'I do not want the place' : 'Take me off the waiting list'}
          </button>
        )}
      </div>
    </div>
  );
}
