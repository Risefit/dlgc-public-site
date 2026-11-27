import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InfoPageView } from '@/components/fly/Info';
import { PAGES, fileUrl, page as findPage } from '@/content/public-site';

/**
 * ONE OF THE CLUB'S PUBLIC INFORMATION PAGES — membership, courses, the fleet,
 * facilities, history and the rest. What each says is in src/content/public-site.ts;
 * to add a page, add it there. Only the pages listed there exist.
 */

export const generateStaticParams = () => PAGES.map((p) => ({ page: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }): Promise<Metadata> {
  const p = findPage((await params).page);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description,
    openGraph: { title: p.title, description: p.description, ...(p.hero ? { images: [fileUrl(p.hero.file)] } : {}) },
  };
}

export default async function InfoRoute({ params }: { params: Promise<{ page: string }> }) {
  const p = findPage((await params).page);
  if (!p) notFound();
  return <InfoPageView page={p} />;
}
