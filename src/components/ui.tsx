import type { ReactNode } from 'react';

/** A small coloured label. The word always says what the colour means. */
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'live' | 'reference' | 'archive' | 'warn' }) {
  const map = {
    neutral: 'bg-skyTint text-navy',
    live: 'bg-goodTint text-good',
    reference: 'bg-skyTint text-sky',
    archive: 'bg-cloud text-slate2 border border-skyLine',
    warn: 'bg-warnTint text-warn',
  } as const;
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${map[tone]}`}>{children}</span>;
}
