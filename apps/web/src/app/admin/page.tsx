import type { Metadata } from 'next';
import { AdminShell } from '@/features/admin/AdminShell';
import { Overview } from '@/features/admin/Overview';
export const metadata: Metadata = { title: 'Administração', robots: { index: false } };
export default function Page() { return <AdminShell><Overview /></AdminShell>; }
