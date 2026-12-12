import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { OrdersPage } from '@/features/dashboard/Orders';
export const metadata: Metadata = { title: 'Histórico de encomendas', robots: { index: false } };
export default function Page() { return <SiteShell><OrdersPage /></SiteShell>; }
