"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft } from "lucide-react";
import { searchTools, liveTools } from "@/lib/tools";
import { categoryMap } from "@/lib/categories";

export function HeroSearch() {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const router = useRouter();
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const results = useMemo(() => (q.trim() ? searchTools(q, 6) : []), [q]);
  const open = focused && q.trim().length > 0;

  function go(slug: string) {
    router.push(`/tools/${slug}/`);
  }

  return (
    <div className="relative mx-auto w-full max-w-xl lg:mx-0">
      <div className="search-shell flex h-[60px] items-center gap-3 px-4">
        <Search className="size-[18px] shrink-0 text-ink-3" />
        <div className="min-w-0 flex-1">
          <span className="mono block text-[7.5px] uppercase tracking-[0.16em] text-ink-3">
            Search {liveTools.length} tools
          </span>
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onFocus={() => {
              if (blurTimer.current) clearTimeout(blurTimer.current);
              setFocused(true);
            }}
            onBlur={() => {
              blurTimer.current = setTimeout(() => setFocused(false), 120);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(results.length - 1, i + 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(0, i - 1));
              }
              if (e.key === "Enter" && results[active]) {
                e.preventDefault();
                go(results[active].slug);
              }
            }}
            placeholder="Try “pdf”, “compress”, “json”…"
            className="mt-0.5 h-6 w-full bg-transparent text-[15px] font-medium outline-none placeholder:text-ink-3"
            aria-label="Search tools"
          />
        </div>
        <kbd className="mono hidden shrink-0 rounded-full border border-line-strong px-2 py-1 text-[8.5px] text-ink-3 sm:block">⌘K</kbd>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border-[1.5px] border-ink bg-surface text-left shadow-[5px_5px_0_var(--ink)] animate-fade-up">
          {results.length === 0 ? (
            <p className="px-4 py-7 text-center text-[13px] text-ink-3">No tools match “{q}”.</p>
          ) : (
            <>
              <div className="mono flex items-center justify-between border-b border-line px-4 py-2 text-[8px] uppercase tracking-[0.14em] text-ink-3">
                <span>Matching tools</span>
                <span>↑↓ to move · ↵ to open</span>
              </div>
              {results.map((t, i) => {
                const cat = categoryMap[t.category];
                return (
                  <button
                    key={t.slug}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(t.slug)}
                    className={`flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left transition-colors last:border-b-0 ${
                      i === active ? "bg-accent text-black" : ""
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold">{t.name}</span>
                      <span className={`mono mt-0.5 block truncate text-[8.5px] uppercase tracking-[0.08em] ${i === active ? "text-black/55" : "text-ink-3"}`}>
                        {cat?.name} · {t.tagline}
                      </span>
                    </span>
                    {i === active && <CornerDownLeft className="size-3.5 shrink-0" />}
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
