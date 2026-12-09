import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ToolList } from "@/components/tool-list";
import { Barcode, PixelSquares, SectionLabel } from "@/components/motifs";
import { toMini } from "@/lib/mini";
import { categories } from "@/lib/categories";
import { countIn, liveTools } from "@/lib/tools";

export const metadata: Metadata = {
  title: "All tools",
  description: "Browse every Kitforge tool — images, PDFs, data, code, text, design, files and more. All free, all local.",
  alternates: { canonical: "/tools/" },
};

export default function AllToolsPage() {
  const tools = liveTools.map(toMini).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mono flex flex-wrap items-center gap-2 text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span>/</span>
        <span className="text-ink-2">Index</span>
      </div>

      <div className="mt-5 grid gap-6 border-b-[1.5px] border-ink pb-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] lg:items-end">
        <div>
          <SectionLabel index="The index">Every tool, one page</SectionLabel>
          <h1 className="display mt-4 text-[clamp(54px,9vw,100px)] leading-[0.82] tracking-[-0.025em]">
            The whole
            <br />
            <em>toolbox.</em>
          </h1>
          <p className="mt-5 max-w-xl text-[14px] leading-relaxed text-ink-2">
            {tools.length} tools across 12 shelves. Filter by name, narrow it down by category, or
            just scroll until something looks useful. Everything runs on your device.
          </p>
        </div>

        <div className="flex items-center justify-between gap-5 lg:flex-col lg:items-end lg:justify-end">
          <div className="text-right">
            <p className="display text-[clamp(64px,9vw,104px)] leading-[0.72] tracking-[-0.03em]">{tools.length}</p>
            <p className="mono mt-2 text-[8px] uppercase tracking-[0.14em] text-ink-3">tools in the shed</p>
          </div>
          <div className="flex items-center gap-3 text-ink-3">
            <PixelSquares className="size-8" />
            <Barcode />
          </div>
        </div>
      </div>

      <div className="mono mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[8.5px] uppercase tracking-[0.1em] text-ink-3">
        {categories.filter((c) => countIn(c.id) > 0).map((c) => (
          <Link key={c.id} href={`/${c.id}/`} className="hover:text-ink">
            {c.name}<span className="text-ink-3"> {countIn(c.id)}</span>
          </Link>
        ))}
        <span className="ml-auto hidden items-center gap-1 text-ink-2 sm:inline-flex">
          index A–Z <ArrowUpRight className="size-3" />
        </span>
      </div>

      <div className="mt-8">
        <ToolList tools={tools} placeholder="Filter all tools…" />
      </div>
    </div>
  );
}
