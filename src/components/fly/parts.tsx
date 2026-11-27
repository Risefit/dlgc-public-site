import type { ReactNode } from 'react';

/** The dark band that opens each page under /fly, after the sales page itself. */
export function FlyHead({ eyebrow, title, lead }: { eyebrow?: string; title: ReactNode; lead?: ReactNode }) {
  return (
    <header className="ground-dark no-print">
      <div className="mx-auto max-w-4xl px-4 pb-9 pt-8 lg:pb-11 lg:pt-10">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/80">{eyebrow}</p>}
        <h1 className="display mt-2 text-4xl text-white lg:text-5xl">{title}</h1>
        {lead && <p className="mt-3 max-w-2xl text-lg text-white/90">{lead}</p>}
      </div>
    </header>
  );
}

export function FlyBody({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-4xl px-4 py-10 lg:py-12">{children}</div>;
}
