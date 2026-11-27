'use client';

import { useState, useTransition } from 'react';
import { completeTestPayment } from '@/app/(site)/actions';

/** The button on the test payment page. It takes no money, and says so. */
export default function TestPay({ orderId, amount }: { orderId: string; amount: string }) {
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  return (
    <div>
      {problem && (
        <p role="alert" className="mb-4 rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">
          {problem}
        </p>
      )}
      <button
        type="button"
        className="pill-solid w-full justify-center !py-4 text-lg disabled:opacity-60 sm:w-auto sm:px-10"
        disabled={pending || leaving}
        onClick={() =>
          startTransition(async () => {
            const r = await completeTestPayment(orderId).catch(() => ({ ok: false as const, message: 'That did not go through. Try again.' }));
            if (r.ok) {
              setLeaving(true);
              window.location.assign(r.go);
            } else setProblem(r.message);
          })
        }
      >
        {pending || leaving ? 'Finishing…' : `Complete test payment of ${amount}`}
      </button>
    </div>
  );
}
