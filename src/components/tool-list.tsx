"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, X, ArrowUpRight } from "lucide-react";
import type { MiniTool } from "@/lib/mini";
import { categoryMap } from "@/lib/categories";
import type { CategoryId } from "@/lib/tools/types";

export function ToolList({
  tools,
  placeholder = "Filter tools…",
  showCategory = true,
}: {
  tools: MiniTool[];
  placeholder?: string;
  showCategory?: boolean;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");

  const cats = useMemo(() => {
    const set = new Map<string, number>();
    tools.forEach((t) => set.set(t.category, (set.get(t.category) ?? 0) + 1));
    return [...set.entries()].sort((a, b) => b[1] - a[1]);
  }, [tools]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return tools
      .filter((t) => cat === "all" || t.category === cat)
      .filter((t) => !term || t.name.toLowerCase().includes(term) || t.tagline.toLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [tools, q, cat]);

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <span className="mono pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[10px] uppercase tracking-[0.08em] text-ink-3">
            Find
          </span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="field h-12 pl-[52px] pr-9 text-[14px]"
          />
          {q ? (
            <button
              onClick={() => setQ("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-3 hover:bg-surface-2 hover:text-ink"
              aria-label="Clear filter"
            >
              <X className="size-4" />
            </button>
          ) : (
            <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          )}
        </div>
        <span className="mono shrink-0 rounded-full border border-line px-3 py-1.5 text-[9px] uppercase tracking-[0.12em] text-ink-3">
          {filtered.length} / {tools.length} tools
        </span>
      </div>

      {showCategory && cats.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button onClick={() => setCat("all")} data-active={cat === "all"} className="chip">
            All
          </button>
          {cats.map(([id, n]) => (
            <button key={id} onClick={() => setCat(id)} data-active={cat === id} className="chip">
              {categoryMap[id as CategoryId]?.name ?? id}
              <span className="opacity-50">{n}</span>
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="mt-10 border-y border-line py-14 text-center">
          <p className="display text-[32px]">Nothing matches “{q}”.</p>
          <p className="mono mt-2 text-[9px] uppercase tracking-[0.12em] text-ink-3">
            try a shorter word, or browse another shelf
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-x-12 border-b border-line lg:grid-cols-2">
          {filtered.map((t, i) => {
            const c = categoryMap[t.category];
            return (
              <Link key={t.slug} href={`/tools/${t.slug}/`} className="tool-row group">
                <span className="tool-row-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0">
                  <span className="tool-row-name">{t.name}</span>
                  <span className="tool-row-tag">{t.tagline}</span>
                </span>
                <span className="tool-row-cat hidden sm:inline-block">{c?.name}</span>
                <ArrowUpRight className="size-3.5 text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
