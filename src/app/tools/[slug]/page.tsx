import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Lock, Smartphone, Zap } from "lucide-react";
import { ToolClient } from "@/components/tool-client";
import { ToolCard } from "@/components/tool-card";
import { CategoryIcon } from "@/components/category-icon";
import { categoryMap } from "@/lib/categories";
import { getTool, liveTools, relatedTools, faqFor, stepsFor } from "@/lib/tools";

export const dynamicParams = false;

export function generateStaticParams() {
  return liveTools.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return {};
  const cat = categoryMap[tool.category];
  return {
    title: tool.name,
    description: tool.summary,
    keywords: tool.keywords,
    alternates: { canonical: `/tools/${tool.slug}/` },
    openGraph: {
      title: `${tool.name} · Kitforge`,
      description: tool.summary,
      url: `/tools/${tool.slug}/`,
      type: "website",
    },
    twitter: { card: "summary", title: `${tool.name} · Kitforge`, description: tool.summary },
    other: { "article:section": cat?.name ?? "" },
  };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  const cat = categoryMap[tool.category];
  const related = relatedTools(tool, 6);
  const faq = faqFor(tool);
  const steps = stepsFor(tool);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: tool.name,
        description: tool.summary,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        url: `https://kitforge.vercel.app/tools/${tool.slug}/`,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: tool.keywords,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://kitforge.vercel.app/" },
          { "@type": "ListItem", position: 2, name: cat?.name, item: `https://kitforge.vercel.app/${tool.category}/` },
          { "@type": "ListItem", position: 3, name: tool.name, item: `https://kitforge.vercel.app/tools/${tool.slug}/` },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="shell py-8 sm:py-12">
        {/* breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
          <Link href="/tools/" className="hover:text-ink">Tools</Link>
          <span>/</span>
          <Link href={`/${tool.category}/`} className="hover:text-ink">{cat?.name}</Link>
          <span>/</span>
          <span className="text-ink-2">{tool.name}</span>
        </div>

        {/* head */}
        <div className="mt-5 flex flex-col gap-5 border-b border-line pb-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span
                className="flex size-9 items-center justify-center rounded-lg border"
                style={{ color: cat?.accent, background: `${cat?.accent}12`, borderColor: `${cat?.accent}30` }}
              >
                <CategoryIcon name={cat?.icon ?? "folder"} className="size-4" />
              </span>
              <Link href={`/${tool.category}/`} className="mono text-[11px] uppercase tracking-wider hover:underline" style={{ color: cat?.accent }}>
                {cat?.name}
              </Link>
            </div>
            <h1 className="mt-3 text-[clamp(28px,4.6vw,40px)] font-extrabold tracking-[-0.025em] leading-[1.05]">
              {tool.name}
            </h1>
            <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-ink-2">{tool.tagline}</p>
          </div>

          <div className="flex flex-wrap gap-1.5 sm:justify-end">
            {[
              { icon: Zap, label: "Instant" },
              { icon: Lock, label: "No upload" },
              { icon: Smartphone, label: "Mobile ready" },
            ].map((b) => (
              <span key={b.label} className="mono inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[10px] uppercase tracking-wider text-ink-3">
                <b.icon className="size-3" strokeWidth={1.8} />
                {b.label}
              </span>
            ))}
          </div>
        </div>

        {/* workspace */}
        <div className="mt-7">
          <ToolClient slug={tool.slug} />
        </div>

        {/* body */}
        <div className="mt-14 grid gap-10 lg:grid-cols-[1.55fr_1fr] lg:gap-14">
          <div>
            <h2 className="text-[20px] font-bold tracking-tight">How it works</h2>
            <ol className="mt-4 space-y-4">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-3.5">
                  <span className="mono mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-line text-[10px] text-ink-3">
                    {i + 1}
                  </span>
                  <p className="text-[13.5px] leading-relaxed text-ink-2">{s}</p>
                </li>
              ))}
            </ol>

            <h2 className="mt-10 text-[20px] font-bold tracking-tight">About {tool.name}</h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">{tool.summary}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {[
                "Runs entirely in your browser",
                "Nothing is uploaded or stored",
                "No account or watermark",
                "Free to use, no ads",
              ].map((x) => (
                <div key={x} className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-[12.5px] text-ink-2">
                  <Check className="size-3.5 shrink-0 text-accent" /> {x}
                </div>
              ))}
            </div>

            <h2 className="mt-10 text-[20px] font-bold tracking-tight">Questions</h2>
            <div className="mt-3 divide-y divide-[var(--line)] border-y border-line">
              {faq.map((f) => (
                <details key={f.q} className="group py-3.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13.5px] font-semibold">
                    {f.q}
                    <span className="text-ink-3 transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 pr-6 text-[13px] leading-relaxed text-ink-3">{f.a}</p>
                </details>
              ))}
            </div>
          </div>

          <aside>
            <div className="rounded-xl border border-line bg-surface p-5">
              <p className="label">Quick facts</p>
              <dl className="mt-3 space-y-2.5 text-[12.5px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Category</dt>
                  <dd>
                    <Link href={`/${tool.category}/`} className="hover:underline">{cat?.name}</Link>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Works with</dt>
                  <dd className="mono text-[11px]">{tool.worksWith.join(", ")}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Price</dt>
                  <dd>Free</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Account</dt>
                  <dd>Not required</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Data</dt>
                  <dd>Stays on device</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-4">
                {tool.keywords.slice(0, 5).map((k) => (
                  <span key={k} className="rounded-md border border-line px-2 py-0.5 text-[10.5px] text-ink-3">{k}</span>
                ))}
              </div>
            </div>
          </aside>
        </div>

        {/* related */}
        {related.length > 0 && (
          <div className="mt-16 border-t border-line pt-9">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[17px] font-bold tracking-tight">More in {cat?.name}</h2>
              <Link href={`/${tool.category}/`} className="btn btn-ghost btn-sm">
                View all <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((t) => (
                <ToolCard key={t.slug} tool={t} />
              ))}
            </div>
          </div>
        )}

        <Link href="/tools/" className="btn btn-ghost btn-sm mt-10 !px-0 text-ink-3">
          <ArrowLeft className="size-3.5" /> All tools
        </Link>
      </div>
    </>
  );
}
