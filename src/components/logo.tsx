export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="7" fill="var(--ink)" />
      <path d="M10 8.5v15" stroke="var(--bg)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M21.5 8.5 13.4 16l8.1 7.5" stroke="var(--bg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23.6" cy="8.6" r="2.6" fill="var(--accent)" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <Logo />
      <span className="text-[17px] font-extrabold tracking-[-0.02em]">
        kit<span className="text-[var(--ink-3)]">forge</span>
      </span>
    </span>
  );
}
