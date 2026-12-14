import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const Skeleton = ({ className }: { className?: string }) => <div className={cn('animate-pulse rounded-xl bg-blush', className)} aria-hidden="true" />;

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl2 border border-dashed border-rose-soft bg-white/60 px-6 py-12 text-center">
      <h3 className="text-xl">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return <div role="alert" className="rounded-xl border border-ruby/30 bg-ruby/5 px-4 py-3 text-sm text-ruby">{message}</div>;
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="hint block">{hint}</span>}
      {error && <span className="field-error block" role="alert">{error}</span>}
    </label>
  );
}

const STATUS_STYLE: Record<string, string> = {
  DRAFT: 'bg-blush text-ink-soft', IN_CREATION: 'bg-blush text-rose-deep', AWAITING_PAYMENT: 'bg-gold-soft/60 text-[#7a5b24]', PAID: 'bg-emerald-50 text-emerald-700',
  PUBLISHED: 'bg-rose-deep text-white', EXPIRED: 'bg-ink/10 text-ink-soft', ARCHIVED: 'bg-ink/10 text-ink-soft',
  PENDING: 'bg-gold-soft/60 text-[#7a5b24]', SUBMITTED: 'bg-blush text-rose-deep', CONFIRMED: 'bg-emerald-50 text-emerald-700', FAILED: 'bg-ruby/10 text-ruby', REFUNDED: 'bg-ink/10 text-ink-soft', CANCELLED: 'bg-ink/10 text-ink-soft',
  ACTIVE: 'bg-emerald-50 text-emerald-700', BLOCKED: 'bg-ruby/10 text-ruby',
};
export const StatusBadge = ({ status, label }: { status: string; label: string }) => <span className={cn('badge', STATUS_STYLE[status] ?? 'bg-blush text-ink')}>{label}</span>;
