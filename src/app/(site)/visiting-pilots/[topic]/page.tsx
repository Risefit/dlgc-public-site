import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InfoPageView } from '@/components/fly/Info';
import { VISITING_PAGES, fileUrl, visitingPage } from '@/content/public-site';

/** One of the visiting pilots' pages. What each says is in src/content/public-site.ts. */

export const generateStaticParams = () => VISITING_PAGES.map((p) => ({ topic: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }): Promise<Metadata> {
  const p = visitingPage((await params).topic);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description,
    openGraph: { title: p.title, description: p.description, ...(p.hero ? { images: [fileUrl(p.hero.file)] } : {}) },
  };
}

export default async function VisitingTopic({ params }: { params: Promise<{ topic: string }> }) {
  const p = visitingPage((await params).topic);
  if (!p) notFound();
  return <InfoPageView page={p} crumbs={[{ href: '/visiting-pilots', text: 'Visiting pilots' }]} />;
}
