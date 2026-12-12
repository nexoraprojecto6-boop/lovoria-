import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { ChooseTemplate } from '@/features/wizard/ChooseTemplate';
export const metadata: Metadata = { title: 'Criar presente', robots: { index: false } };
export default function Page() { return <SiteShell><Suspense fallback={null}><ChooseTemplate /></Suspense></SiteShell>; }
