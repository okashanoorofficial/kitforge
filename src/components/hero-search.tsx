"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft } from "lucide-react";
import { searchTools } from "@/lib/tools";
import { categoryMap } from "@/lib/categories";
import { CategoryIcon } from "./category-icon";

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
    <div className="relative mx-auto w-full max-w-xl">
      <div className="flex h-14 items-center gap-3 rounded-xl border border-line-strong bg-surface px-4 shadow-sm transition-colors focus-within:border-accent">
        <Search className="size-5 shrink-0 text-ink-3" />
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
          placeholder="Search 200+ tools — try “pdf”, “compress”, “json”"
          className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3"
          aria-label="Search tools"
        />
        <kbd className="mono hidden rounded border border-line px-1.5 py-0.5 text-[10px] text-ink-3 sm:block">⌘K</kbd>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-xl border border-line-strong bg-surface text-left shadow-2xl animate-fade-up">
          {results.length === 0 ? (
            <p className="px-4 py-6 text-center text-[13px] text-ink-3">No tools match “{q}”.</p>
          ) : (
            results.map((t, i) => {
              const cat = categoryMap[t.category];
              return (
                <button
                  key={t.slug}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(t.slug)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                    i === active ? "bg-surface-2" : ""
                  }`}
                >
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-md border"
                    style={{ color: cat?.accent, background: `${cat?.accent}12`, borderColor: `${cat?.accent}30` }}
                  >
                    <CategoryIcon name={cat?.icon ?? "folder"} className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{t.name}</span>
                    <span className="block truncate text-[11.5px] text-ink-3">{cat?.name} · {t.tagline}</span>
                  </span>
                  {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-ink-3" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
