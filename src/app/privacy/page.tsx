import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { PixelSquares, SectionLabel } from "@/components/motifs";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Kitforge does with your data: nothing leaves your browser. Here is the full picture.",
  alternates: { canonical: "/privacy/" },
};

export default function PrivacyPage() {
  return (
    <div className="shell py-8 sm:py-10">
      <div className="mono flex flex-wrap items-center gap-2 text-[8.5px] uppercase tracking-[0.12em] text-ink-3">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span>/</span>
        <span className="text-ink-2">Privacy</span>
      </div>

      <div className="mt-5 overflow-hidden rounded-[26px] border-[1.5px] border-ink">
        <div className="relative bg-accent p-7 text-black sm:p-10">
          <div className="dither pointer-events-none absolute inset-0 opacity-[0.09]" />
          <div className="relative">
            <p className="mono flex items-center gap-2 text-[8.5px] uppercase tracking-[0.15em] text-black/55">
              <Lock className="size-3" /> Plain language / no fine print
            </p>
            <h1 className="display mt-4 text-[clamp(48px,7vw,88px)] leading-[0.86]">
              Your files <em>stay yours.</em>
            </h1>
            <p className="mt-5 max-w-xl text-[13.5px] leading-relaxed on-pink-dim">
              This page explains what happens to your data when you use Kitforge. It is short because there is not
              much to explain.
            </p>
          </div>
          <PixelSquares className="absolute right-6 top-6 size-9 text-black/50" />
        </div>

        <div className="bg-surface p-7 sm:p-10">
          <div className="max-w-2xl">
            <div className="space-y-9">
              <section>
                <SectionLabel index="01">Files and text</SectionLabel>
                <h2 className="display mt-2 text-[30px] leading-none">Nothing is uploaded.</h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                  Every tool runs inside your browser. When you open a file, it is read by the page on your device and
                  processed with local browser APIs. <strong className="text-ink">Your files are never uploaded</strong> to
                  Kitforge or to any third party. There is no backend that receives them, because the tools do not need one.
                </p>
              </section>

              <section>
                <SectionLabel index="02">Accounts and cookies</SectionLabel>
                <h2 className="display mt-2 text-[30px] leading-none">No account. One tiny key.</h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                  There are no accounts. Nothing asks for an email address. The only thing stored on your device is your
                  theme preference (light or dark), kept in <code className="mono text-[11.5px]">localStorage</code> under the
                  key <code className="mono text-[11.5px]">kf-theme</code>. You can clear it at any time from your browser
                  settings. No advertising or tracking cookies are set.
                </p>
              </section>

              <section>
                <SectionLabel index="03">Analytics and ads</SectionLabel>
                <h2 className="display mt-2 text-[30px] leading-none">No trackers. No ad slots.</h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                  There are no ad networks, no sponsor slots and no behavioural analytics scripts. The site does not try
                  to follow you across the web. If that changes, this page will say so before it happens.
                </p>
              </section>

              <section>
                <SectionLabel index="04">Hosting logs</SectionLabel>
                <h2 className="display mt-2 text-[30px] leading-none">Page requests, not file contents.</h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                  Kitforge is served by Netlify. Like any web host, Netlify may keep standard technical logs (such as the
                  requested URL, time and IP address) for security and reliability. Those logs relate to the page request,
                  not to the contents of the files you process, which never reach the server.
                </p>
              </section>

              <section>
                <SectionLabel index="05">Changes</SectionLabel>
                <h2 className="display mt-2 text-[30px] leading-none">Short, and it stays short.</h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                  If this policy changes, the update will appear on this page. Because the source is public, you can also
                  read the code to see exactly what the tools do.
                </p>
              </section>
            </div>

            <p className="mono mt-12 border-t border-line pt-6 text-[9px] uppercase tracking-[0.13em] text-ink-3">
              Last updated · December 2026
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
