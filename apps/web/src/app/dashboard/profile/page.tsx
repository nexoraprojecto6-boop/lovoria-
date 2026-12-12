import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { ProfilePage } from '@/features/dashboard/Profile';
export const metadata: Metadata = { title: 'Perfil', robots: { index: false } };
export default function Page() { return <SiteShell><ProfilePage /></SiteShell>; }
