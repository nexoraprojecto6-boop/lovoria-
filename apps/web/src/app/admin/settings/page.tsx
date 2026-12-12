import type { Metadata } from 'next';
import { AdminShell } from '@/features/admin/AdminShell';
import { Settings } from '@/features/admin/Settings';
export const metadata: Metadata = { title: 'Administração', robots: { index: false } };
export default function Page() { return <AdminShell><Settings /></AdminShell>; }
