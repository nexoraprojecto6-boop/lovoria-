import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { DashboardHome } from '@/features/dashboard/DashboardHome';
export const metadata: Metadata = { title: 'Os meus presentes', robots: { index: false } };
export default function Page() { return <SiteShell><DashboardHome /></SiteShell>; }
