import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Tool } from "@/lib/tools/types";
import { categoryMap } from "@/lib/categories";
import { CategoryIcon } from "./category-icon";

export function ToolCard({ tool, showCategory = false, index }: { tool: Tool; showCategory?: boolean; index?: number }) {
  const cat = categoryMap[tool.category];
  return (
    <Link
      href={`/tools/${tool.slug}/`}
      className="card card-hover group flex items-start gap-3 p-3.5"
    >
      {typeof index === "number" && (
        <span className="mono pt-1 text-[10px] tabular-nums text-ink-3">{String(index + 1).padStart(2, "0")}</span>
      )}
      <span
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border"
        style={{ color: cat?.accent, background: `${cat?.accent}12`, borderColor: `${cat?.accent}30` }}
      >
        <CategoryIcon name={cat?.icon ?? "folder"} className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[13.5px] font-semibold leading-tight">{tool.name}</span>
          <ArrowUpRight className="size-3.5 shrink-0 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug text-ink-3">{tool.tagline}</span>
        {showCategory && (
          <span className="mono mt-1.5 block text-[10px] uppercase tracking-wider" style={{ color: cat?.accent }}>
            {cat?.name}
          </span>
        )}
      </span>
    </Link>
  );
}
