import type { Metadata } from 'next';
import { AdminShell } from '@/features/admin/AdminShell';
import { Users } from '@/features/admin/Users';
export const metadata: Metadata = { title: 'Administração', robots: { index: false } };
export default function Page() { return <AdminShell><Users /></AdminShell>; }
