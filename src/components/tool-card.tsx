import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Tool } from "@/lib/tools/types";
import { categoryMap } from "@/lib/categories";

export function ToolCard({ tool, showCategory = false, index }: { tool: Tool; showCategory?: boolean; index?: number }) {
  const cat = categoryMap[tool.category];
  return (
    <Link href={`/tools/${tool.slug}/`} className="tool-row group">
      {typeof index === "number" ? (
        <span className="tool-row-num">{String(index + 1).padStart(2, "0")}</span>
      ) : (
        <span className="tool-row-num text-transparent">00</span>
      )}
      <span className="min-w-0">
        <span className="tool-row-name">{tool.name}</span>
        <span className="tool-row-tag">{tool.tagline}</span>
      </span>
      {showCategory && <span className="tool-row-cat hidden sm:inline-block">{cat?.name}</span>}
      <ArrowUpRight className="size-3.5 text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}
