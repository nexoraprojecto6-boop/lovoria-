import type { Metadata } from 'next';
import { AdminShell } from '@/features/admin/AdminShell';
import { Commerce } from '@/features/admin/Commerce';
export const metadata: Metadata = { title: 'Administração', robots: { index: false } };
export default function Page() { return <AdminShell><Commerce /></AdminShell>; }
