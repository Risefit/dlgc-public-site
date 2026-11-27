import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InfoPageView } from '@/components/fly/Info';
import { COURSE_PAGES, coursePage, fileUrl } from '@/content/public-site';

/** One course's own page. What each says is in src/content/public-site.ts (COURSE_PAGES). */

export const generateStaticParams = () => COURSE_PAGES.map((p) => ({ course: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
  const p = coursePage((await params).course);
  if (!p) return {};
  return { title: p.title, description: p.description, openGraph: { title: p.title, description: p.description, ...(p.hero ? { images: [fileUrl(p.hero.file)] } : {}) } };
}

export default async function CourseRoute({ params }: { params: Promise<{ course: string }> }) {
  const p = coursePage((await params).course);
  if (!p) notFound();
  return <InfoPageView page={p} crumbs={[{ href: '/courses', text: 'Courses' }]} />;
}
