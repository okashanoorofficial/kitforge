import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Keyboard, ShieldCheck, Sparkles, Wallet,
} from "lucide-react";
import { HeroSearch } from "@/components/hero-search";
import { ToolCard } from "@/components/tool-card";
import { Barcode, Marquee, PixelCat, PixelSquares, SectionLabel } from "@/components/motifs";
import { categories } from "@/lib/categories";
import { countIn, liveTools, popularTools, toolsIn } from "@/lib/tools";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const total = liveTools.length;

  const marqueeItems = [
    `${total} tools in the shed`,
    "No uploads",
    "No accounts",
    "No ads",
    "Free forever",
    "Works offline",
    "Made by a person",
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b-[1.5px] border-ink">
        <div className="pointer-events-none absolute inset-0 grid-paper opacity-60" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[460px] ambient" />
        <div className="shell relative pb-10 pt-10 sm:pt-14">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
            <p className="mono text-[9px] uppercase tracking-[0.16em] text-ink-2">
              <span className="mr-2 inline-block size-1.5 animate-pulse bg-accent align-middle" />
              Browser toolbox / est. 2025
            </p>
            <p className="mono hidden text-[9px] uppercase tracking-[0.16em] text-ink-3 sm:block">
              All systems local ↓
            </p>
          </div>

          <div className="mt-9 grid items-start gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-14">
            <div>
              <h1 className="display text-[clamp(52px,8.8vw,108px)] leading-[0.84] tracking-[-0.025em]">
                Small tools.
                <br />
                <em>Sharp edges.</em>
                <br />
                Zero <span className="headline-mark">uploads.</span>
              </h1>

              <p className="mt-7 max-w-xl text-[14.5px] leading-[1.65] text-ink-2 sm:text-[15.5px]">
                {total} focused tools for images, PDFs, data, code and the small jobs in between.
                Open one, use it, close the tab. Nothing gets uploaded — and nothing asks you to sign up.
              </p>

              <div className="mt-7">
                <HeroSearch />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-1.5">
                <span className="mono mr-1 text-[9px] uppercase tracking-[0.14em] text-ink-3">Popular shelves</span>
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

            <aside className="relative mx-auto w-full max-w-[390px] lg:mx-0">
              <div className="relative overflow-hidden rounded-[26px] border-[1.5px] border-ink bg-accent text-black">
                <div className="flex items-center justify-between border-b border-black/35 px-4 py-2.5">
                  <span className="mono text-[8.5px] uppercase tracking-[0.14em]">Fig. 01 — House cat</span>
                  <span className="mono flex items-center gap-1.5 text-[8.5px] uppercase tracking-[0.14em]">
                    <span className="size-1.5 rounded-full bg-black" /> local
                  </span>
                </div>

                <div className="relative px-7 pb-5 pt-7">
                  <div className="dither pointer-events-none absolute inset-0 text-black opacity-[0.08]" />
                  <PixelCat className="relative mx-auto w-full max-w-[286px] text-black" label="Pixel cat, the Kitforge mascot" />
                </div>

                <div className="flex items-end justify-between gap-4 border-t border-black/35 px-4 py-3">
                  <div>
                    <p className="display text-[24px] leading-none">Felis localis</p>
                    <p className="mono mt-1 text-[7.5px] uppercase tracking-[0.14em] text-black/60">
                      does not fetch · cannot fetch
                    </p>
                  </div>
                  <Barcode className="mb-0.5 text-black/80" />
                </div>

                <div className="absolute right-4 top-14 rotate-6 rounded-full border-[1.5px] border-black bg-[color:var(--cream)] px-3 py-2 text-center">
                  <p className="mono text-[7px] font-bold uppercase leading-[1.2] tracking-[0.12em] text-black">
                    No<br />upload
                  </p>
                </div>
              </div>

              <p className="mono mt-3 flex items-center justify-between gap-3 text-[8.5px] uppercase tracking-[0.13em] text-ink-3">
                <span>100% of the work happens in this tab</span>
                <span className="shrink-0">0 bytes travel</span>
              </p>
            </aside>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-[1.5px] overflow-hidden rounded-2xl border-[1.5px] border-ink bg-ink md:grid-cols-4">
            {[
              { k: "01", v: `${total}`, label: "working tools", note: "and counting" },
              { k: "02", v: "12", label: "shelves", note: "no filler" },
              { k: "03", v: "0", label: "bytes uploaded", note: "ever" },
              { k: "04", v: "$0", label: "price", note: "no ads, no account" },
            ].map((s, i) => (
              <div
                key={s.label}
                className={`flex items-end justify-between gap-2 p-4 sm:p-5 ${
                  i === 2 ? "bg-accent text-black" : i === 3 ? "bg-ink text-bg" : "bg-bg"
                }`}
              >
                <div>
                  <p className="mono text-[8px] uppercase tracking-[0.14em] opacity-55">{s.k} / {s.label}</p>
                  <p className="display mt-2 text-[38px] leading-none tracking-[-0.02em] sm:text-[44px]">{s.v}</p>
                </div>
                <p className="mono max-w-[70px] text-right text-[7.5px] uppercase leading-[1.4] tracking-[0.1em] opacity-60">
                  {s.note}
                </p>
              </div>
            ))}
          </div>
        </div>

        <Marquee items={marqueeItems} />
      </section>

      {/* Popular */}
      <section className="shell py-14 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <SectionLabel index="01">Start here</SectionLabel>
            <h2 className="display mt-3 text-[clamp(34px,5vw,54px)] leading-[0.95]">
              The tools people <em>open first.</em>
            </h2>
          </div>
          <Link href="/tools/" className="btn btn-sm">
            All tools <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-x-12 border-b border-line lg:grid-cols-2">
          {popularTools.slice(0, 16).map((t, i) => (
            <ToolCard key={t.slug} tool={t} index={i} showCategory />
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="mono text-[9px] uppercase tracking-[0.13em] text-ink-3">
            <span className="text-ink">16</span> of {total} tools shown · sorted by how often they get opened
          </p>
          <Link href="/tools/" className="mono text-[9.5px] uppercase tracking-[0.1em] underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            Open the full index ↗
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section className="border-y-[1.5px] border-ink bg-[color-mix(in_srgb,var(--surface)_55%,var(--bg))]">
        <div className="shell py-14 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <SectionLabel index="02">The shelves</SectionLabel>
              <h2 className="display mt-3 text-[clamp(34px,5vw,54px)] leading-[0.95]">
                Twelve shelves. <em>No filler.</em>
              </h2>
              <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-ink-2">
                Every shelf is built around a real job. If a tool is listed, it works — there are no
                “coming soon” cards and no dead ends.
              </p>
            </div>
            <div className="hidden items-center gap-3 text-ink-3 sm:flex">
              <PixelSquares className="size-7" />
              <span className="mono max-w-[110px] text-[8px] uppercase leading-[1.5] tracking-[0.12em]">
                ordered by usefulness, not alphabet
              </span>
            </div>
          </div>

          <div className="mt-8 grid gap-x-12 border-b border-line lg:grid-cols-2">
            {categories.filter((c) => countIn(c.id) > 0).map((c, i) => (
              <Link key={c.id} href={`/${c.id}/`} className="cat-row">
                <span className="tool-row-num self-start pt-1">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0">
                  <span className="cat-row-name display block">{c.name}</span>
                  <span className="cat-row-desc block">{c.description}</span>
                </span>
                <span className="flex items-center gap-3 self-start pt-1">
                  <span className="mono text-[9px] uppercase tracking-[0.1em] text-ink-3">{countIn(c.id)} tools</span>
                  <ArrowUpRight className="size-4 text-ink-3" />
                </span>
              </Link>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <span className="stamp"><span className="size-1.5 bg-ink" /> {toolsIn("images").length} image tools</span>
            <span className="stamp"><span className="size-1.5 bg-ink" /> {toolsIn("pdf").length} pdf tools</span>
            <span className="mono text-[9px] uppercase tracking-[0.12em] text-ink-3">
              + ten more shelves inside the index
            </span>
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="shell py-14 sm:py-16">
        <div className="overflow-hidden rounded-[26px] border-[1.5px] border-ink bg-ink text-bg">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rule-inverse border-b p-7 sm:p-9 lg:border-b-0 lg:border-r">
              <p className="mono flex items-center gap-2 text-[8.5px] uppercase tracking-[0.15em] on-ink-faint">
                <span className="inline-block size-1.5 bg-accent" /> 03 / Why kitforge
              </p>
              <h2 className="display mt-4 text-[clamp(38px,5vw,58px)] leading-[0.92]">
                Built like a toolbox,
                <br />
                <em className="text-accent">not a funnel.</em>
              </h2>
              <p className="mt-5 max-w-md text-[13px] leading-relaxed on-ink-dim">
                Most online tools want your email, your files or thirty seconds of your patience.
                Kitforge is the opposite: open a page, do the thing, close the tab.
              </p>
              <Link href="/about/" className="btn btn-accent btn-sm mt-6">
                Read the story <ArrowRight className="size-3" />
              </Link>

              <div className="mt-9 flex items-end justify-between gap-4">
                <PixelCat className="w-24 text-accent" label="" />
                <Barcode className="mb-1 on-ink-faint" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2">
              {[
                { icon: Sparkles, title: "Instant", body: "No queues, no uploads, no waiting for a server. The work happens in your tab." },
                { icon: ShieldCheck, title: "Private by default", body: "Files are read on your device. Nothing is stored, logged or sent to a backend." },
                { icon: Keyboard, title: "Keyboard-first", body: "Press ⌘K anywhere, type three letters, hit enter. The pointer is optional." },
                { icon: Wallet, title: "Free and ad-free", body: "No banners, no sponsorships, no paywalled export. The whole tool is the product." },
              ].map((f, i) => (
                <div
                  key={f.title}
                  className={`rule-inverse p-6 sm:p-7 ${i % 2 === 0 ? "sm:border-r" : ""} ${i < 2 ? "border-b" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <f.icon className="size-4 text-accent" strokeWidth={1.5} />
                    <span className="mono text-[8px] tracking-[0.12em] on-ink-faint">0{i + 1}</span>
                  </div>
                  <h3 className="display mt-5 text-[26px] leading-none">{f.title}</h3>
                  <p className="mt-2.5 text-[11.5px] leading-relaxed on-ink-dim">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="shell pb-6 pt-2">
        <div className="relative overflow-hidden rounded-[26px] border-[1.5px] border-ink bg-accent px-6 py-12 text-black sm:px-12 sm:py-16">
          <div className="dither pointer-events-none absolute inset-0 opacity-[0.1]" />
          <PixelSquares className="absolute right-6 top-6 size-10 opacity-60" />
          <div className="relative mx-auto max-w-3xl text-center">
            <p className="mono text-[8.5px] uppercase tracking-[0.16em] on-pink-faint">[ No sign-up · no upload · no nonsense ]</p>
            <h2 className="display mt-4 text-[clamp(40px,7vw,74px)] leading-[0.9]">
              Open a tool.
              <br />
              <em>Get on with your day.</em>
            </h2>
            <p className="mx-auto mt-5 max-w-md text-[13px] leading-relaxed on-pink-dim">
              {total} tools are ready right now, with more arriving as they are built and tested.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <Link href="/tools/" className="btn btn-solid btn-lg">
                Browse all tools <ArrowRight className="size-4" />
              </Link>
              <Link href="/images/" className="btn btn-lg">
                Try the image tools
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Marquee
        items={["Made for the small jobs", "No account required", "Everything stays local", "Open source", "Free forever"]}
        tone="pink"
        duration={38}
      />
    </>
  );
}
