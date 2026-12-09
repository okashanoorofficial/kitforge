"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft, Command } from "lucide-react";
import { searchTools, popularTools, liveTools } from "@/lib/tools";
import { categoryMap } from "@/lib/categories";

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
        className="group flex h-9 items-center gap-2 rounded-full border border-line-strong px-2.5 text-left text-ink-3 transition-colors hover:border-ink hover:bg-surface-2 hover:text-ink"
        aria-label="Search tools"
      >
        <Search className="size-[15px] shrink-0" />
        <span className={`mono text-[9px] uppercase tracking-[0.08em] ${compact ? "hidden xl:inline" : ""}`}>Search</span>
        <kbd className="mono hidden items-center gap-0.5 rounded-full border border-line px-1.5 py-0.5 text-[8px] text-ink-3 lg:flex">
          <Command className="size-2" />K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/55 px-3 pt-[10vh] backdrop-blur-sm animate-fade-in" onMouseDown={() => setOpen(false)}>
          <div
            className="w-full max-w-2xl overflow-hidden rounded-[22px] border-[1.5px] border-ink bg-surface shadow-[8px_8px_0_var(--ink)] animate-fade-up"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="mono flex items-center justify-between border-b border-ink bg-ink px-4 py-2.5 text-[8.5px] uppercase tracking-[0.14em] text-bg">
              <span>Kitforge index / {liveTools.length} tools</span>
              <span>esc to close</span>
            </div>
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-ink-3" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => { setQ(e.target.value); setActive(0); }}
                onKeyDown={onKeyDown}
                placeholder="Type a tool, a file type or a job…"
                className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-ink-3"
              />
            </div>

            <div className="max-h-[52vh] overflow-y-auto">
              {!q.trim() && (
                <div className="mono flex items-center justify-between border-b border-line px-4 py-2 text-[8px] uppercase tracking-[0.14em] text-ink-3">
                  <span>Most opened</span>
                  <span>↑↓ move · ↵ open</span>
                </div>
              )}
              {results.length === 0 && (
                <div className="px-3 py-12 text-center">
                  <p className="display text-[30px]">No match.</p>
                  <p className="mono mt-2 text-[9px] uppercase tracking-[0.12em] text-ink-3">try a shorter word</p>
                </div>
              )}
              {results.map((t, i) => {
                const cat = categoryMap[t.category];
                return (
                  <button
                    key={t.slug}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(t.slug)}
                    className={`tool-row w-full border-t-0 border-b border-line text-left ${i === active ? "bg-accent text-black" : ""}`}
                  >
                    <span className={`tool-row-num ${i === active ? "!text-black/50" : ""}`}>{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0">
                      <span className="tool-row-name">{t.name}</span>
                      <span className="tool-row-tag">{t.tagline}</span>
                    </span>
                    <span className={`tool-row-cat hidden sm:inline-block ${i === active ? "!border-black/35 !text-black/60" : ""}`}>{cat?.name}</span>
                    {i === active && <CornerDownLeft className="size-3.5 shrink-0" />}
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
