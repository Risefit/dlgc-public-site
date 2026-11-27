import type { MetadataRoute } from 'next';
import { flyAddress } from '@/lib/fly-orders';
import { stripeReady, stripeTestKey } from '@/lib/stripe';

/**
 * What search engines are asked to leave alone: /robots.txt.
 *
 * While payments are a preview (no live Stripe key) that is everything.
 * Afterwards the public pages are open to them, and the private ones — the
 * staff pages, and the pages that belong to one customer's order or voucher —
 * never are.
 */
export default function robots(): MetadataRoute.Robots {
  const live = stripeReady() && !stripeTestKey();
  if (!live) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/office', '/pay/', '/thanks', '/v/', '/api/'] }],
    sitemap: `${flyAddress()}/sitemap.xml`,
  };
}
