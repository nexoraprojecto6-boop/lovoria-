import type { Metadata } from 'next';
import { GiftView } from '@/features/gift/GiftView';

// Presentes são privados por link: nunca indexáveis.
export const metadata: Metadata = { title: 'Um presente para si', robots: { index: false, follow: false, nocache: true } };

export default async function GiftPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <GiftView slug={slug} />;
}
