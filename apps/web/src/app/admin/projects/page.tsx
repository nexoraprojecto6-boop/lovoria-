import type { Metadata } from 'next';
import { AdminShell } from '@/features/admin/AdminShell';
import { Projects } from '@/features/admin/Projects';
export const metadata: Metadata = { title: 'Administração', robots: { index: false } };
export default function Page() { return <AdminShell><Projects /></AdminShell>; }
