import type { Metadata } from 'next';
import type { ReactNode } from 'react';

/**
 * THE STAFF PAGES — /office. Not for the public and not for search engines.
 * Who may open them is decided in src/lib/staff.ts and checked three times:
 * by middleware.ts on the way in, by the page itself, and by every action.
 */
export const metadata: Metadata = {
  title: { default: 'Office', template: '%s · DLGC office' },
  robots: { index: false, follow: false },
};

export default function OfficeLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-cloud">{children}</div>;
}
