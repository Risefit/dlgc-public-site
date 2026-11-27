'use client';

/** Prints the page it is on. The site's header, footer and buttons are left off the paper. */
export default function PrintButton({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {children}
    </button>
  );
}
