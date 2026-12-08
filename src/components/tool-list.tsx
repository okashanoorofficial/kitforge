"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { MiniTool } from "@/lib/mini";
import { categoryMap } from "@/lib/categories";
import { CategoryIcon } from "./category-icon";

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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="field h-11 pl-9 pr-9 text-[14px]"
          />
          {q && (
            <button
              onClick={() => setQ("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-3 hover:text-ink"
              aria-label="Clear filter"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <span className="mono shrink-0 text-[11px] text-ink-3">
          {filtered.length} tool{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {showCategory && cats.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button onClick={() => setCat("all")} data-active={cat === "all"} className="chip">
            All
          </button>
          {cats.map(([id, n]) => (
            <button key={id} onClick={() => setCat(id)} data-active={cat === id} className="chip">
              {categoryMap[id as keyof typeof categoryMap]?.name ?? id}
              <span className="opacity-50">{n}</span>
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-sm text-ink-3">Nothing matches “{q}”.</p>
      ) : (
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => {
            const c = categoryMap[t.category];
            return (
              <Link key={t.slug} href={`/tools/${t.slug}/`} className="card card-hover group flex items-start gap-3 p-3.5">
                <span
                  className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border"
                  style={{ color: c?.accent, background: `${c?.accent}12`, borderColor: `${c?.accent}30` }}
                >
                  <CategoryIcon name={c?.icon ?? "folder"} className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold leading-tight">{t.name}</span>
                  <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug text-ink-3">{t.tagline}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
