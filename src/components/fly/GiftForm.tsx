'use client';

import { useState, useTransition } from 'react';
import { startGiftOrder } from '@/app/(site)/actions';

/**
 * BUY A FLIGHT AS A GIFT — how many, an optional message, and where to send
 * the voucher. Nothing about the person flying is asked for: they give their
 * own name, and confirm they meet the limits, when they choose their date.
 *
 * Handed everything it shows by the page; imports nothing from the content.
 */
const box = 'w-full rounded-lg border-2 border-skyLine bg-white px-4 py-3 text-ink focus:border-sky focus:outline-none';
const label = 'mb-1.5 block font-medium text-navy';

export default function GiftForm({ product, test, termsUrl }: { product: { id: string; name: string; pricePence: number; max: number }; test: boolean; termsUrl: string }) {
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [leaving, setLeaving] = useState(false);
  const pounds = (p: number) => (p % 100 === 0 ? `£${p / 100}` : `£${(p / 100).toFixed(2)}`);
  const total = product.pricePence * quantity;
  const busy = pending || leaving;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setProblem(null);
    startTransition(async () => {
      let r;
      try {
        r = await startGiftOrder({ product: product.id, quantity, message, buyerName, email, website });
      } catch {
        r = { ok: false as const, message: 'That did not go through. Check your connection and try again. Nothing has been charged.' };
      }
      if (r.ok) {
        setLeaving(true);
        window.location.assign(r.go);
      } else setProblem(r.message);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <section className="card p-5 sm:p-6">
        <p className={label} id="gift-count">
          How many vouchers
        </p>
        <div className="flex flex-wrap items-center gap-3" role="group" aria-labelledby="gift-count">
          <button type="button" className="tap w-12 justify-center rounded-lg border-2 border-skyLine text-xl font-semibold text-navy disabled:opacity-40" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}>
            <span aria-hidden="true">−</span>
            <span className="sr-only">One fewer</span>
          </button>
          <output className="w-10 text-center text-2xl font-semibold text-navy" aria-live="polite">
            {quantity}
          </output>
          <button type="button" className="tap w-12 justify-center rounded-lg border-2 border-skyLine text-xl font-semibold text-navy disabled:opacity-40" disabled={quantity >= product.max} onClick={() => setQuantity(quantity + 1)}>
            <span aria-hidden="true">+</span>
            <span className="sr-only">One more</span>
          </button>
          <span className="text-sm text-inkMuted">One voucher is one flight for one person.</span>
        </div>

        <div className="mt-5">
          <label htmlFor="gift-message" className={label}>
            A message to print on the voucher <span className="font-normal text-slate2">(optional)</span>
          </label>
          <textarea id="gift-message" rows={3} maxLength={400} value={message} onChange={(e) => setMessage(e.target.value)} className={box} placeholder="Happy birthday, Dad. Enjoy the view." />
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="gift-name" className={label}>
              Your name
            </label>
            <input id="gift-name" type="text" autoComplete="name" maxLength={120} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className={box} />
          </div>
          <div>
            <label htmlFor="gift-email" className={label}>
              Your email address
            </label>
            <input id="gift-email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="gift-email-hint" className={box} />
            <p id="gift-email-hint" className="mt-1.5 text-sm text-slate2">
              The voucher comes to you, so the surprise is yours to give.
            </p>
          </div>
          <div className="hidden" aria-hidden="true">
            <label htmlFor="gift-website">Website</label>
            <input id="gift-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>
        </div>
      </section>

      <section className="card-panel p-5 sm:p-6" aria-label="Summary">
        <div aria-live="assertive">
          {problem && (
            <p role="alert" className="mb-4 rounded-card border-l-4 border-bad bg-badTint px-4 py-3 text-bad">
              {problem}
            </p>
          )}
        </div>
        <p className="text-navy">
          <span className="font-semibold">
            {product.name} gift voucher{quantity > 1 ? ` × ${quantity}` : ''}
          </span>
          <span className="block text-2xl font-semibold">
            {pounds(total)} <span className="text-base font-normal text-inkMuted">nothing more to pay</span>
          </span>
        </p>
        <button type="submit" className="pill-solid mt-5 w-full justify-center !py-4 text-lg disabled:opacity-60 sm:w-auto sm:px-10" disabled={busy}>
          {busy ? 'Taking you to payment…' : test ? `Continue to test payment · ${pounds(total)}` : `Pay ${pounds(total)} securely`}
        </button>
        <p className="mt-3 text-sm text-inkMuted">
          Pay by card, Apple Pay or Google Pay on the next screen. Payment is handled by Stripe; the club never sees your card.
          The voucher is valid for twelve months and whoever holds it chooses the date. By buying you accept the{' '}
          <a href={termsUrl} target="_blank" rel="noopener noreferrer" className="link">
            flight experience terms<span className="sr-only"> (PDF, opens in a new tab)</span>
          </a>
          .
        </p>
      </section>
    </form>
  );
}
