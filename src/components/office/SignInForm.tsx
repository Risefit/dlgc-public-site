'use client';

import { useState, useTransition } from 'react';
import { signIn } from '@/app/office/actions';

/** The staff sign-in form. The password goes straight to the server and is kept nowhere here. */
export default function SignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setProblem(null);
        startTransition(async () => {
          try {
            const r = await signIn({ email, password });
            if (r.ok) window.location.assign('/office');
            else setProblem(r.message);
          } catch {
            setProblem('Signing in did not work just now. Check your connection and try again.');
          }
        });
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="office-email" className="block font-semibold text-navy">
          Email address
        </label>
        <input
          id="office-email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 block min-h-[48px] w-full rounded-lg border border-slate-400 bg-white px-3 text-ink"
        />
      </div>
      <div>
        <label htmlFor="office-password" className="block font-semibold text-navy">
          Password
        </label>
        <input
          id="office-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 block min-h-[48px] w-full rounded-lg border border-slate-400 bg-white px-3 text-ink"
        />
      </div>
      <div aria-live="polite">
        {problem && (
          <p role="alert" className="rounded-lg border border-bad bg-badTint px-3 py-2 text-bad">
            {problem}
          </p>
        )}
      </div>
      <button type="submit" disabled={pending} className="pill-solid w-full justify-center disabled:opacity-60">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
