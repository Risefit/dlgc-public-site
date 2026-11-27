import { notFound } from 'next/navigation';

/**
 * Any other address. It exists so that a mistyped address gets the site's
 * own "not found" page (src/app/(site)/not-found.tsx), with the
 * club's menu round it, and not a bare one.
 */
export default function Missing() {
  notFound();
}
