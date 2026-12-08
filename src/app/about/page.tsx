import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { liveTools } from "@/lib/tools";

export const metadata: Metadata = {
  title: "About",
  description: "Why Kitforge exists, how it is built and what it will never do with your files.",
  alternates: { canonical: "/about/" },
};

export default function AboutPage() {
  return (
    <div className="shell py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <p className="label">About</p>
        <h1 className="display mt-3 text-[clamp(38px,6.5vw,60px)] leading-[0.96]">
          Small tools, <span className="italic">taken seriously.</span>
        </h1>

        <div className="mt-8 space-y-5 text-[14.5px] leading-[1.75] text-ink-2">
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
            The design is deliberately quiet — dark by default, one accent colour, no pop-ups. Each tool is a single
            focused screen. If something does not work, it should fail honestly rather than pretend.
          </p>
        </div>

        <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
          {[
            { k: "No accounts", v: "Nothing to sign up for, nothing to log in to." },
            { k: "No ads", v: "No banners, no sponsors, no affiliate links." },
            { k: "No uploads", v: "Your files stay in this tab, on your device." },
          ].map((x) => (
            <div key={x.k} className="bg-surface p-5">
              <p className="text-[13.5px] font-bold">{x.k}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink-3">{x.v}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-12 text-[20px] font-bold tracking-tight">How it is built</h2>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
          Kitforge is a Next.js app with a typed registry of tools. Text and data tools share a small set of engines;
          file tools use the Canvas API, Web Crypto, <code className="mono text-[12.5px]">pdf-lib</code> and{" "}
          <code className="mono text-[12.5px]">fflate</code> in the browser. There is no database, no user table and
          no storage bucket. The source is public, so you can check that claim instead of taking my word for it.
        </p>

        <h2 className="mt-10 text-[20px] font-bold tracking-tight">Who makes it</h2>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
          My name is Okashanoor. I build small, useful things on the web — often from a phone, usually late. Kitforge
          started as a personal toolbox and grew into something worth sharing. If a tool is missing, that is usually
          because it has not been built properly yet, not because it was forgotten.
        </p>

        <div className="mt-10 flex flex-wrap gap-2 border-t border-line pt-8">
          <Link href="/tools/" className="btn btn-accent">
            Browse the tools <ArrowRight className="size-4" />
          </Link>
          <a href="https://github.com/okashanoorofficial/kitforge" target="_blank" rel="noreferrer" className="btn">
            View the source
          </a>
          <Link href="/privacy/" className="btn btn-ghost">
            Privacy
          </Link>
        </div>
      </div>
    </div>
  );
}
