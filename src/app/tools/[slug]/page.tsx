import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, Lock, Smartphone, Zap } from "lucide-react";
import { ToolClient } from "@/components/tool-client";
import { ToolCard } from "@/components/tool-card";
import { SectionLabel } from "@/components/motifs";
import { Barcode } from "@/components/motifs";
import { categoryMap } from "@/lib/categories";
import { getTool, liveTools, relatedTools, faqFor, stepsFor } from "@/lib/tools";

export const dynamicParams = false;

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.URL ?? "https://kitforgee.netlify.app";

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
  const toolNumber = liveTools.findIndex((t) => t.slug === tool.slug) + 1;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: tool.name,
        description: tool.summary,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        url: `${SITE}/tools/${tool.slug}/`,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: tool.keywords,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: cat?.name, item: `${SITE}/${tool.category}/` },
          { "@type": "ListItem", position: 3, name: tool.name, item: `${SITE}/tools/${tool.slug}/` },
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

      <div className="shell py-8 sm:py-10">
        {/* breadcrumb */}
        <div className="mono flex flex-wrap items-center gap-2 text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
          <Link href="/tools/" className="hover:text-ink">Index</Link>
          <span>/</span>
          <Link href={`/${tool.category}/`} className="hover:text-ink">{cat?.name}</Link>
          <span>/</span>
          <span className="text-ink-2">{tool.name}</span>
        </div>

        {/* head */}
        <div className="mt-5 grid gap-7 border-b-[1.5px] border-ink pb-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="min-w-0">
            <SectionLabel index={`Tool ${String(toolNumber).padStart(3, "0")} / ${cat?.name}`}>
              Runs in your browser
            </SectionLabel>
            <h1 className="display mt-4 text-[clamp(44px,7vw,74px)] leading-[0.86] tracking-[-0.025em]">
              {tool.name}
            </h1>
            <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-ink-2">{tool.tagline}</p>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {[
                { icon: Zap, label: "Instant" },
                { icon: Lock, label: "No upload" },
                { icon: Smartphone, label: "Mobile ready" },
              ].map((b) => (
                <span key={b.label} className="tag">
                  <b.icon className="size-3" strokeWidth={1.8} />
                  {b.label}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-end justify-between gap-4 sm:flex-col sm:items-end">
            <div className="text-right">
              <p className="mono text-[8px] uppercase tracking-[0.14em] text-ink-3">Kitforge / local tool</p>
              <p className="display mt-1 text-[38px] leading-none tracking-[-0.02em]">No. {String(toolNumber).padStart(3, "0")}</p>
            </div>
            <Barcode className="mb-1 text-ink-3" />
          </div>
        </div>

        {/* workspace */}
        <div className="mt-7">
          <div className="tool-frame">
            <div className="tool-frame-head">
              <span>[ Workbench ]</span>
              <span className="flex items-center gap-2">
                <span className="inline-block size-1.5 rounded-full bg-[var(--accent)]" />
                local session · no upload
              </span>
            </div>
            <div className="tool-frame-body">
              <ToolClient slug={tool.slug} />
            </div>
          </div>
        </div>

        {/* body */}
        <div className="mt-14 grid gap-10 lg:grid-cols-[1.55fr_1fr] lg:gap-14">
          <div>
            <h2 className="display text-[34px] leading-none">How it works</h2>
            <ol className="mt-5 border-b border-line">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-4 border-t border-line py-4">
                  <span className="display shrink-0 text-[26px] leading-none text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                  <p className="pt-0.5 text-[13.5px] leading-relaxed text-ink-2">{s}</p>
                </li>
              ))}
            </ol>

            <h2 className="display mt-10 text-[34px] leading-none">About {tool.name}</h2>
            <p className="mt-4 text-[13.5px] leading-relaxed text-ink-2">{tool.summary}</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {[
                "Runs entirely in your browser",
                "Nothing is uploaded or stored",
                "No account or watermark",
                "Free to use, no ads",
              ].map((x) => (
                <div key={x} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-[12px] text-ink-2">
                  <Check className="size-3.5 shrink-0" /> {x}
                </div>
              ))}
            </div>

            <h2 className="display mt-10 text-[34px] leading-none">Questions</h2>
            <div className="mt-4 border-y border-line">
              {faq.map((f) => (
                <details key={f.q} className="group border-b border-line py-4 last:border-b-0">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13.5px] font-semibold">
                    {f.q}
                    <span className="mono text-[16px] font-normal text-ink-3 transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 pr-6 text-[12.5px] leading-relaxed text-ink-3">{f.a}</p>
                </details>
              ))}
            </div>
          </div>

          <aside>
            <div className="sticky top-24 rounded-[22px] border-[1.5px] border-ink bg-surface p-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <p className="label">Quick facts</p>
                <span className="mono text-[8px] uppercase tracking-[0.12em] text-ink-3">KF / {String(toolNumber).padStart(3, "0")}</span>
              </div>
              <dl className="mt-3 space-y-2.5 text-[12.5px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Shelf</dt>
                  <dd>
                    <Link href={`/${tool.category}/`} className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">{cat?.name}</Link>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Works with</dt>
                  <dd className="mono text-[10px]">{tool.worksWith.join(", ")}</dd>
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
                {tool.keywords.slice(0, 6).map((k) => (
                  <span key={k} className="rounded-full border border-line px-2 py-1 text-[9.5px] text-ink-3">{k}</span>
                ))}
              </div>
              <div className="mt-5 rounded-xl bg-accent p-3 text-black">
                <p className="mono text-[7.5px] uppercase leading-[1.5] tracking-[0.12em] text-black/60">
                  This page does not talk to a server. There is nothing to upload, log or leak.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {/* related */}
        {related.length > 0 && (
          <div className="mt-16 border-t-[1.5px] border-ink pt-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <SectionLabel index="Next">More from this shelf</SectionLabel>
                <h2 className="display mt-2 text-[34px] leading-none">Keep <em>forging.</em></h2>
              </div>
              <Link href={`/${tool.category}/`} className="mono text-[9px] uppercase tracking-[0.12em] underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                all {cat?.name.toLowerCase()} tools ↗
              </Link>
            </div>
            <div className="grid gap-x-12 border-b border-line lg:grid-cols-2">
              {related.map((t, i) => (
                <ToolCard key={t.slug} tool={t} index={i} showCategory />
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
