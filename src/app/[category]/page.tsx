import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { ToolList } from "@/components/tool-list";
import { Barcode, PixelSquares, SectionLabel } from "@/components/motifs";
import { toMini } from "@/lib/mini";
import { categories, categoryMap } from "@/lib/categories";
import { toolsIn } from "@/lib/tools";

export function generateStaticParams() {
  // Only prerender categories that actually have tools.
  return categories.filter((c) => toolsIn(c.id).length > 0).map((c) => ({ category: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const c = categoryMap[category as keyof typeof categoryMap];
  if (!c) return {};
  return {
    title: `${c.name} tools`,
    description: `${c.description} Free, local and no sign-up.`,
    alternates: { canonical: `/${c.id}/` },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const c = categoryMap[category as keyof typeof categoryMap];
  if (!c) notFound();

  const tools = toolsIn(c.id);
  if (tools.length === 0) notFound();

  const others = categories.filter((x) => x.id !== c.id && toolsIn(x.id).length > 0);
  const index = categories.findIndex((x) => x.id === c.id);

  return (
    <div className="shell py-8 sm:py-10">
      <div className="mono flex flex-wrap items-center gap-2 text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
        <Link href="/tools/" className="hover:text-ink">Index</Link>
        <span>/</span>
        <span className="text-ink-2">{c.name}</span>
      </div>

      <div className="mt-5 overflow-hidden rounded-[26px] border-[1.5px] border-ink">
        <div className="grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.55fr)]">
          <div className="relative bg-surface p-6 sm:p-9">
            <div className="pointer-events-none absolute inset-0 grid-paper opacity-50" />
            <div className="relative">
              <SectionLabel index={`Shelf ${String(index + 1).padStart(2, "0")} / 12`}>{c.name}</SectionLabel>
              <h1 className="display mt-4 text-[clamp(48px,8vw,88px)] leading-[0.85] tracking-[-0.02em]">
                {c.name}
                <br />
                <em>tools.</em>
              </h1>
              <p className="mt-5 max-w-lg text-[14px] leading-relaxed text-ink-2">{c.description}</p>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="stamp">{tools.length} tools</span>
                <span className="stamp">runs locally</span>
                <span className="stamp">no account</span>
                <span className="stamp">free</span>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden border-t-[1.5px] border-ink bg-accent p-6 text-black lg:border-l-[1.5px] lg:border-t-0 sm:p-8">
            <div className="dither pointer-events-none absolute inset-0 opacity-[0.09]" />
            <div className="relative flex h-full flex-col justify-between gap-10">
              <div className="flex items-start justify-between gap-4">
                <p className="mono text-[8px] uppercase tracking-[0.14em] text-black/55">On this shelf</p>
                <PixelSquares className="size-8 opacity-70" />
              </div>
              <div>
                <p className="display text-[clamp(72px,10vw,124px)] leading-[0.72] tracking-[-0.03em]">{String(tools.length).padStart(2, "0")}</p>
                <p className="mono mt-4 max-w-[160px] text-[8px] uppercase leading-[1.5] tracking-[0.12em] text-black/60">
                  working tools, tested in the browser
                </p>
              </div>
              <div className="flex items-end justify-between gap-4">
                <span className="mono text-[8px] uppercase tracking-[0.12em] text-black/50">KF / {String(index + 1).padStart(2, "0")}</span>
                <Barcode className="text-black/70" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <ToolList tools={tools.map(toMini)} placeholder={`Filter ${c.name.toLowerCase()} tools…`} showCategory={false} />
      </div>

      <div className="mt-14 border-t border-line pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionLabel index="Next">Keep browsing</SectionLabel>
            <h2 className="display mt-2 text-[34px] leading-none">Other shelves <em>in the shed.</em></h2>
          </div>
          <Link href="/tools/" className="mono text-[9px] uppercase tracking-[0.12em] underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            full index ↗
          </Link>
        </div>
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {others.slice(0, 6).map((o) => (
            <Link key={o.id} href={`/${o.id}/`} className="card card-hover group flex items-center gap-4 p-4">
              <span className="mono text-[9px] text-ink-3">{String(categories.findIndex((x) => x.id === o.id) + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1">
                <span className="display block text-[24px] leading-none">{o.name}</span>
                <span className="mono mt-1 block text-[8px] uppercase tracking-[0.12em] text-ink-3">{toolsIn(o.id).length} tools</span>
              </span>
              <ArrowUpRight className="size-4 text-ink-3" />
            </Link>
          ))}
        </div>
        <Link href="/" className="btn btn-ghost btn-sm mt-7 !px-0 text-ink-3">
          <ArrowLeft className="size-3.5" /> Back home
        </Link>
      </div>
    </div>
  );
}
