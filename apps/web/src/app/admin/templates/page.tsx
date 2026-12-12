import type { Metadata } from 'next';
import { AdminShell } from '@/features/admin/AdminShell';
import { Templates } from '@/features/admin/Templates';
export const metadata: Metadata = { title: 'Administração', robots: { index: false } };
export default function Page() { return <AdminShell><Templates /></AdminShell>; }
