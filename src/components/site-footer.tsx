import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "./logo";
import { Barcode, PixelSquares } from "./motifs";
import { categories } from "@/lib/categories";
import { countIn, liveTools } from "@/lib/tools";

export function SiteFooter() {
  const total = liveTools.length;
  return (
    <footer className="mt-24 border-t-[1.5px] border-ink">
      <div className="shell pb-8 pt-12 sm:pt-16">
        <div className="flex flex-col gap-10 border-b border-line pb-10 lg:flex-row lg:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              <Logo size={31} />
              <span className="wordmark text-[23px] leading-none">kitforge<span className="mono ml-0.5 align-top text-[8px] text-ink-3">®</span></span>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed text-ink-2">
              A working toolbox for the small jobs — files, images, PDFs, data and code. Every tool runs in
              the tab you already have open. Nothing is uploaded, nothing asks for an account.
            </p>
            <div className="mt-5 flex items-center gap-3 text-ink-3">
              <PixelSquares className="size-5" />
              <Barcode />
              <span className="mono text-[8.5px] uppercase tracking-[0.12em]">KF-{total}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div>
              <div className="label mb-3">Shelves</div>
              <ul className="space-y-2 text-[13px]">
                {categories.filter((c) => countIn(c.id) > 0).slice(0, 4).map((c) => (
                  <li key={c.id}>
                    <Link href={`/${c.id}/`} className="text-ink-2 transition-colors hover:text-ink">
                      {c.name} <span className="mono text-[9px] text-ink-3">{countIn(c.id)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="label mb-3">More</div>
              <ul className="space-y-2 text-[13px]">
                {categories.filter((c) => countIn(c.id) > 0).slice(4, 8).map((c) => (
                  <li key={c.id}>
                    <Link href={`/${c.id}/`} className="text-ink-2 transition-colors hover:text-ink">
                      {c.name} <span className="mono text-[9px] text-ink-3">{countIn(c.id)}</span>
                    </Link>
                  </li>
                ))}
                <li><Link href="/tools/" className="text-ink-2 transition-colors hover:text-ink">All tools</Link></li>
              </ul>
            </div>
            <div>
              <div className="label mb-3">Site</div>
              <ul className="space-y-2 text-[13px]">
                <li><Link href="/about/" className="text-ink-2 transition-colors hover:text-ink">About</Link></li>
                <li><Link href="/privacy/" className="text-ink-2 transition-colors hover:text-ink">Privacy</Link></li>
                <li>
                  <a href="https://github.com/okashanoorofficial/kitforge" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink-2 transition-colors hover:text-ink">
                    Source <ArrowUpRight className="size-3" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-5 text-[11.5px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Kitforge. Built by a person, not a dashboard.</p>
          <p className="mono text-[9px] uppercase tracking-[0.13em]">Files stay on your device · No account · No watermark</p>
        </div>

        <div className="mt-8 select-none overflow-hidden" aria-hidden="true">
          <p className="display -mb-[0.16em] text-[clamp(64px,18vw,210px)] leading-[0.78] tracking-[-0.03em]">
            kitforge<span className="text-accent">.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
