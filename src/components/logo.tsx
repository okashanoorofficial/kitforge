export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="0" y="0" width="32" height="32" rx="7" fill="var(--ink)" />
      <path
        d="M10.5 7.5v17M23.5 7.5 13 16l10.5 8.5"
        stroke="var(--accent)"
        strokeWidth="3.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="23.5" y="23.5" width="3.2" height="3.2" fill="var(--cream)" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <Logo size={27} />
      <span className="flex items-start gap-0.5">
        <span className="wordmark text-[20px] leading-none">kitforge</span>
        <span className="mono mt-[1px] text-[7px] leading-none text-ink-3">®</span>
      </span>
    </span>
  );
}
