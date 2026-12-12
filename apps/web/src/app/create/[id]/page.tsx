import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { Wizard } from '@/features/wizard/Wizard';
export const metadata: Metadata = { title: 'Criar presente', robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <SiteShell><Wizard id={id} /></SiteShell>; }
