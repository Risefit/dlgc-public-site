import type { MetadataRoute } from 'next';
import { COURSE_PAGES, PAGES, VISITING_PAGES } from '@/content/public-site';
import { flyAddress } from '@/lib/fly-orders';

/** The list of public pages, for search engines: /sitemap.xml. */
export default function sitemap(): MetadataRoute.Sitemap {
  const at = flyAddress();
  const paths = [
    '/',
    '/book',
    '/gift',
    '/redeem',
    ...PAGES.map((p) => `/${p.slug}`),
    '/membership/apply',
    '/courses',
    ...COURSE_PAGES.flatMap((p) => [`/courses/${p.slug}`, `/courses/${p.slug}/book`]),
    '/visiting-pilots',
    ...VISITING_PAGES.map((p) => `/visiting-pilots/${p.slug}`),
  ];
  return paths.map((path) => ({ url: at + path, changeFrequency: 'monthly', priority: path === '/' ? 1 : path === '/book' ? 0.9 : 0.6 }));
}
