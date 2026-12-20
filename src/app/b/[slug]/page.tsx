import { notFound } from 'next/navigation';
import { BriefWorkspace } from '@/components/BriefWorkspace';
import { getBriefBySlug } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function BriefPage({ params }: PageProps) {
  const { slug } = await params;
  const brief = await getBriefBySlug(slug);

  if (!brief) {
    notFound();
  }

  return <BriefWorkspace initialBrief={brief} />;
}
