import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ToolList } from "@/components/tool-list";
import { CategoryIcon } from "@/components/category-icon";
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
    <div className="shell py-10 sm:py-14">
      <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
        <Link href="/tools/" className="hover:text-ink">All tools</Link>
        <span>/</span>
        <span className="text-ink-2">{c.name}</span>
      </div>

      <div className="mt-6 flex flex-col gap-6 border-b border-line pb-9 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3">
            <span
              className="flex size-11 items-center justify-center rounded-lg border"
              style={{ color: c.accent, background: `${c.accent}12`, borderColor: `${c.accent}30` }}
            >
              <CategoryIcon name={c.icon} className="size-5" />
            </span>
            <p className="label" style={{ color: c.accent }}>
              {String(index + 1).padStart(2, "0")} / 12
            </p>
          </div>
          <h1 className="display mt-4 text-[clamp(36px,6vw,58px)] leading-[0.96]">
            {c.name} <span className="italic">tools</span>
          </h1>
          <p className="mt-4 text-[14.5px] leading-relaxed text-ink-2">{c.description}</p>
        </div>
        <div className="shrink-0">
          <p className="mono text-[11px] uppercase tracking-wider text-ink-3">{tools.length} tools</p>
          <p className="mono mt-1 text-[11px] text-ink-3">local · free · no account</p>
        </div>
      </div>

      <div className="mt-8">
        <ToolList tools={tools.map(toMini)} placeholder={`Filter ${c.name.toLowerCase()} tools…`} showCategory={false} />
      </div>

      <div className="mt-14 border-t border-line pt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[15px] font-bold tracking-tight">Keep browsing</h2>
          <Link href="/tools/" className="text-[12.5px] text-ink-3 hover:text-ink">All categories</Link>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {others.slice(0, 6).map((o) => (
            <Link key={o.id} href={`/${o.id}/`} className="card card-hover flex items-center gap-3 p-3.5">
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-md border"
                style={{ color: o.accent, background: `${o.accent}12`, borderColor: `${o.accent}30` }}
              >
                <CategoryIcon name={o.icon} className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold">{o.name}</span>
                <span className="mono block text-[10px] text-ink-3">{toolsIn(o.id).length} tools</span>
              </span>
              <ArrowRight className="size-3.5 text-ink-3" />
            </Link>
          ))}
        </div>
        <Link href="/" className="btn btn-ghost btn-sm mt-6 !px-0 text-ink-3">
          <ArrowLeft className="size-3.5" /> Back home
        </Link>
      </div>
    </div>
  );
}
