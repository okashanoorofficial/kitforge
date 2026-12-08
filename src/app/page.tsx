import Link from "next/link";
import {
  ArrowRight, Zap, ShieldCheck, Keyboard, CircleDollarSign, Laptop, Sparkles,
} from "lucide-react";
import { HeroSearch } from "@/components/hero-search";
import { ToolCard } from "@/components/tool-card";
import { CategoryIcon } from "@/components/category-icon";
import { categories } from "@/lib/categories";
import { countIn, liveTools, popularTools, toolsIn } from "@/lib/tools";

export default function HomePage() {
  const total = liveTools.length;
  const ticker = liveTools.slice(0, 26).map((t) => t.name);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 grid-paper opacity-70" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] ambient" />
        <div className="pointer-events-none absolute inset-0 noise" />
        <div className="shell relative pb-14 pt-16 sm:pb-20 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="mono inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1.5 text-[10.5px] uppercase tracking-[0.16em] text-ink-2 backdrop-blur">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-accent" />
                <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
              </span>
              {total} tools · no uploads · no account
            </span>

            <h1 className="display mt-6 text-[clamp(42px,8.5vw,84px)] leading-[0.94] tracking-[-0.03em]">
              The sharpest little
              <br className="hidden sm:block" /> tools on the web,
              <br className="hidden sm:block" />{" "}
              <span className="italic text-accent">all in one place.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-ink-2 sm:text-[16.5px]">
              Compress, convert, clean and calculate. {total} focused tools for images, PDFs, data and code —
              every one of them runs in your browser, so your files never leave your device.
            </p>

            <div className="mt-8">
              <HeroSearch />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
              {["images", "pdf", "developer", "text", "design", "utilities"].map((id) => {
                const c = categories.find((x) => x.id === id)!;
                return (
                  <Link key={id} href={`/${id}/`} className="chip">
                    {c.name}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
            {[
              { icon: Sparkles, value: `${total}`, label: "working tools" },
              { icon: Laptop, value: "12", label: "categories" },
              { icon: ShieldCheck, value: "0", label: "bytes uploaded" },
              { icon: CircleDollarSign, value: "Free", label: "no ads, ever" },
            ].map((s) => (
              <div key={s.label} className="bg-bg-2/80 px-4 py-5 text-center backdrop-blur">
                <s.icon className="mx-auto size-4 text-ink-3" strokeWidth={1.6} />
                <p className="mt-2 text-[20px] font-bold tracking-tight">{s.value}</p>
                <p className="mono mt-0.5 text-[10px] uppercase tracking-wider text-ink-3">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ticker */}
        <div className="relative border-t border-line bg-bg-2/40 py-2.5">
          <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
            <div className="flex shrink-0 animate-marquee gap-6 pr-6">
              {[...ticker, ...ticker].map((name, i) => (
                <span key={i} className="mono whitespace-nowrap text-[10.5px] uppercase tracking-[0.14em] text-ink-3">
                  {name} <span className="text-accent">·</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Popular */}
      <section className="shell py-16 sm:py-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="label">Start here</p>
            <h2 className="mt-2 text-[26px] font-bold tracking-tight sm:text-[30px]">The tools people open first</h2>
          </div>
          <Link href="/tools/" className="btn btn-sm">
            All tools <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {popularTools.slice(0, 16).map((t, i) => (
            <ToolCard key={t.slug} tool={t} index={i} showCategory />
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="border-y border-line bg-bg-2/30">
        <div className="shell py-16 sm:py-20">
          <div className="max-w-xl">
            <p className="label">Browse by job</p>
            <h2 className="mt-2 text-[26px] font-bold tracking-tight sm:text-[30px]">
              Twelve shelves, no filler
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">
              Every category is built around a real task. If a tool is listed, it works — there are no
              “coming soon” placeholders.
            </p>
          </div>

          <div className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {categories.filter((c) => countIn(c.id) > 0).map((c) => {
              const n = countIn(c.id);
              const top = toolsIn(c.id).slice(0, 3);
              return (
                <Link key={c.id} href={`/${c.id}/`} className="card card-hover group flex flex-col p-5">
                  <div className="flex items-start justify-between">
                    <span
                      className="flex size-10 items-center justify-center rounded-lg border"
                      style={{ color: c.accent, background: `${c.accent}12`, borderColor: `${c.accent}30` }}
                    >
                      <CategoryIcon name={c.icon} className="size-5" />
                    </span>
                    <span className="mono text-[11px] text-ink-3">{n} tools</span>
                  </div>
                  <h3 className="mt-4 flex items-center gap-1.5 text-[17px] font-bold tracking-tight">
                    {c.name}
                    <ArrowRight className="size-4 text-ink-3 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">{c.description}</p>
                  {top.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {top.map((t) => (
                        <span key={t.slug} className="rounded-md border border-line px-2 py-0.5 text-[11px] text-ink-2">
                          {t.name}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="shell py-16 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <p className="label">Why Kitforge</p>
            <h2 className="display mt-3 text-[clamp(30px,4.5vw,44px)] leading-[1.02]">
              Built like a tool,
              <br /> not like a funnel.
            </h2>
            <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-ink-2">
              Most online tools want your email, your files or thirty seconds of your patience. Kitforge is the
              opposite: open a page, do the thing, close the tab.
            </p>
            <Link href="/about/" className="btn btn-sm mt-6">
              Read the story <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
            {[
              { icon: Zap, title: "Instant", body: "No queues, no uploads, no waiting for a server to finish. The work happens in your tab." },
              { icon: ShieldCheck, title: "Private by default", body: "Files are read on your device. Nothing is stored, logged or sent to a backend." },
              { icon: Keyboard, title: "Keyboard-first", body: "Press ⌘K anywhere, type three letters, hit enter. The pointer is optional." },
              { icon: CircleDollarSign, title: "Free and ad-free", body: "No banners, no sponsorships, no paywalled export. The whole tool is the product." },
            ].map((f) => (
              <div key={f.title} className="bg-surface p-6">
                <f.icon className="size-5 text-accent" strokeWidth={1.6} />
                <h3 className="mt-3 text-[15px] font-bold tracking-tight">{f.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="shell pb-4">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface px-6 py-14 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 grid-paper opacity-50" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-40 ambient" />
          <div className="relative">
            <p className="label">No sign-up</p>
            <h2 className="display mt-3 text-[clamp(30px,5vw,48px)] leading-[1.02]">
              Open a tool. <span className="italic">Get on with your day.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[14.5px] text-ink-2">
              {total} tools are ready right now, with more arriving as they are built and tested.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <Link href="/tools/" className="btn btn-accent btn-lg">
                Browse all tools <ArrowRight className="size-4" />
              </Link>
              <Link href="/images/" className="btn btn-lg">
                Try the image tools
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
