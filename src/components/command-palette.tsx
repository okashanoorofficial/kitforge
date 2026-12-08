"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft, Command } from "lucide-react";
import { searchTools, popularTools } from "@/lib/tools";
import { categoryMap } from "@/lib/categories";
import { CategoryIcon } from "./category-icon";

export function CommandPalette({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      document.body.style.overflow = "hidden";
      return () => { clearTimeout(t); document.body.style.overflow = ""; };
    }
  }, [open]);

  const results = useMemo(() => (q.trim() ? searchTools(q, 30) : popularTools.slice(0, 8)), [q]);

  function go(slug: string) {
    setOpen(false);
    router.push(`/tools/${slug}/`);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(results.length - 1, i + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    if (e.key === "Enter" && results[active]) { e.preventDefault(); go(results[active].slug); }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group flex h-9 items-center gap-2 rounded-md border border-line bg-bg-2 px-2.5 text-left text-[13px] text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2 sm:w-64"
        aria-label="Search tools"
      >
        <Search className="size-4 shrink-0" />
        <span className={`flex-1 truncate ${compact ? "sr-only sm:not-sr-only" : ""}`}>Search tools…</span>
        <kbd className="mono hidden items-center gap-0.5 rounded border border-line px-1.5 py-0.5 text-[10px] text-ink-3 sm:flex">
          <Command className="size-2.5" />K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-3 pt-[12vh] backdrop-blur-sm animate-fade-in" onMouseDown={() => setOpen(false)}>
          <div
            className="w-full max-w-xl overflow-hidden rounded-xl border border-line-strong bg-surface shadow-2xl animate-fade-up"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-ink-3" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => { setQ(e.target.value); setActive(0); }}
                onKeyDown={onKeyDown}
                placeholder="Search 200+ tools — try “pdf”, “hash”, “resize”"
                className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-ink-3"
              />
              <kbd className="mono rounded border border-line px-1.5 py-0.5 text-[10px] text-ink-3">ESC</kbd>
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {!q.trim() && <div className="label px-2 py-2">Popular</div>}
              {results.length === 0 && (
                <div className="px-3 py-10 text-center text-sm text-ink-3">No tools match “{q}”.</div>
              )}
              {results.map((t, i) => {
                const cat = categoryMap[t.category];
                return (
                  <button
                    key={t.slug}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(t.slug)}
                    className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors ${i === active ? "bg-surface-2" : ""}`}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-line" style={{ color: cat?.accent, background: `${cat?.accent}14` }}>
                      <CategoryIcon name={cat?.icon ?? "folder"} className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold">{t.name}</span>
                      <span className="block truncate text-[12px] text-ink-3">{cat?.name} · {t.tagline}</span>
                    </span>
                    {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-ink-3" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
