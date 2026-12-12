import Link from 'next/link';

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#B9486E" />
      <path d="M32 49C18 40 12 32 12 24.5 12 18.7 16.5 14 22.2 14c3.9 0 7.3 2.1 9.8 5.6C34.5 16.1 37.9 14 41.8 14 47.5 14 52 18.7 52 24.5 52 32 46 40 32 49Z" fill="#FFFBF8" />
      <path d="M20 26.5 32 35l12-8.5" fill="none" stroke="#B9486E" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = '/', tagline = false }: { href?: string; tagline?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-deep" aria-label="LOVORIA — página inicial">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-2xl font-semibold tracking-[0.06em] text-rose-deep">LOVORIA</span>
        {tagline && <span className="mt-1 text-[11px] italic text-ink-soft">Every Memory Deserves a Story.</span>}
      </span>
    </Link>
  );
}
