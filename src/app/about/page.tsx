import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Barcode, PixelCat, PixelSquares, SectionLabel } from "@/components/motifs";
import { liveTools } from "@/lib/tools";

export const metadata: Metadata = {
  title: "About",
  description: "Why Kitforge exists, how it is built and what it will never do with your files.",
  alternates: { canonical: "/about/" },
};

export default function AboutPage() {
  return (
    <div className="shell py-8 sm:py-10">
      <div className="mono flex flex-wrap items-center gap-2 text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span>/</span>
        <span className="text-ink-2">About</span>
      </div>

      <div className="mt-5 overflow-hidden rounded-[26px] border-[1.5px] border-ink bg-surface">
        <div className="grid lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)]">
          <div className="rule-inverse relative flex flex-col justify-between gap-10 border-b-[1.5px] border-ink bg-ink p-7 text-bg sm:p-9 lg:border-b-0 lg:border-r-[1.5px]">
            <div>
              <p className="mono flex items-center gap-2 text-[8.5px] uppercase tracking-[0.15em] on-ink-faint">
                <span className="inline-block size-1.5 bg-accent" /> The long version
              </p>
              <h1 className="display mt-4 text-[clamp(48px,6vw,76px)] leading-[0.86]">
                Small tools,
                <br />
                <em className="text-accent">taken seriously.</em>
              </h1>
              <p className="mt-5 max-w-sm text-[13px] leading-relaxed on-ink-dim">
                {liveTools.length} browser tools for the jobs that show up in the middle of real work.
                No accounts, no ads, no upload step.
              </p>
            </div>

            <div>
              <PixelCat className="w-28 text-accent" label="" />
              <div className="mt-6 flex items-end justify-between gap-4">
                <PixelSquares className="size-8 on-ink-faint" />
                <Barcode className="on-ink-faint" />
              </div>
            </div>
          </div>

          <div className="p-7 sm:p-10">
            <SectionLabel index="01">Why this exists</SectionLabel>
            <div className="mt-5 space-y-5 text-[13.5px] leading-[1.75] text-ink-2">
              <p>
                Kitforge is a collection of {liveTools.length} browser tools for the jobs that show up in the middle of
                real work: a photo that is too heavy to upload, a PDF that needs two pages removed, a CSV that needs
                sorting before it goes into a report.
              </p>
              <p>
                Most of these tasks already have a website. The problem is that the website usually wants an account,
                shows three banners, uploads your file to a server you have never heard of, and then puts a watermark on
                the result. I wanted the opposite: a page that opens fast, does one job well, and forgets you were there.
              </p>
              <p>
                So everything here runs locally. When you open an image, a PDF or a spreadsheet, it is read by this
                browser tab and processed on your device. There is no upload step, because there is no server step.
                That also means it works on a plane, on a locked-down work laptop, and on a phone with a bad signal.
              </p>
              <p>
                The design is deliberately loud in one place and quiet everywhere else — cream paper, black ink, one
                pink accent. Each tool is a single focused screen. If something does not work, it should fail honestly
                rather than pretend.
              </p>
            </div>

            <div className="mt-9 grid gap-px overflow-hidden rounded-2xl border-[1.5px] border-ink bg-ink sm:grid-cols-3">
              {[
                { k: "No accounts", v: "Nothing to sign up for, nothing to log in to." },
                { k: "No ads", v: "No banners, no sponsors, no affiliate links." },
                { k: "No uploads", v: "Your files stay in this tab, on your device." },
              ].map((x) => (
                <div key={x.k} className="bg-surface p-5">
                  <p className="display text-[22px] leading-none">{x.k}</p>
                  <p className="mt-2 text-[11px] leading-relaxed text-ink-3">{x.v}</p>
                </div>
              ))}
            </div>

            <h2 className="display mt-10 text-[32px] leading-none">How it is built</h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
              Kitforge is a Next.js app with a typed registry of tools. Text and data tools share a small set of engines;
              file tools use the Canvas API, Web Crypto, <code className="mono text-[11.5px]">pdf-lib</code> and{" "}
              <code className="mono text-[11.5px]">fflate</code> in the browser. There is no database, no user table and
              no storage bucket. The source is public, so you can check that claim instead of taking my word for it.
            </p>

            <h2 className="display mt-8 text-[32px] leading-none">Who makes it</h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
              My name is Okashanoor. I build small, useful things on the web — often from a phone, usually late. Kitforge
              started as a personal toolbox and grew into something worth sharing. If a tool is missing, that is usually
              because it has not been built properly yet, not because it was forgotten.
            </p>

            <div className="mt-9 flex flex-wrap gap-2 border-t border-line pt-7">
              <Link href="/tools/" className="btn btn-accent">
                Browse the tools <ArrowRight className="size-4" />
              </Link>
              <a href="https://github.com/okashanoorofficial/kitforge" target="_blank" rel="noreferrer" className="btn">
                View the source <ArrowUpRight className="size-3.5" />
              </a>
              <Link href="/privacy/" className="btn btn-ghost">
                Privacy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
