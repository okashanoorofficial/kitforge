import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Kitforge does with your data: nothing leaves your browser. Here is the full picture.",
  alternates: { canonical: "/privacy/" },
};

export default function PrivacyPage() {
  return (
    <div className="shell py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <p className="label">Privacy</p>
        <h1 className="display mt-3 text-[clamp(38px,6.5vw,58px)] leading-[0.96]">
          Your files <span className="italic">stay yours.</span>
        </h1>
        <p className="mt-5 text-[14.5px] leading-relaxed text-ink-2">
          This page explains, in plain language, what happens to your data when you use Kitforge. It is short
          because there is not much to explain.
        </p>

        <div className="mt-10 space-y-9">
          <section>
            <h2 className="text-[18px] font-bold tracking-tight">Files and text</h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">
              Every tool runs inside your browser. When you open a file, it is read by the page on your device and
              processed with local browser APIs. <strong className="text-ink">Your files are never uploaded</strong> to
              Kitforge or to any third party. There is no backend that receives them, because the tools do not need one.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold tracking-tight">Accounts and cookies</h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">
              There are no accounts. Nothing asks for an email address. The only thing stored on your device is your
              theme preference (light or dark), kept in <code className="mono text-[12.5px]">localStorage</code> under the
              key <code className="mono text-[12.5px]">kf-theme</code>. You can clear it at any time from your browser
              settings. No advertising or tracking cookies are set.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold tracking-tight">Analytics and ads</h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">
              There are no ad networks, no sponsor slots and no behavioural analytics scripts. The site does not try
              to follow you across the web. If that changes, this page will say so before it happens.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold tracking-tight">Hosting logs</h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">
              Kitforge is served by Vercel. Like any web host, Vercel may keep standard technical logs (such as the
              requested URL, time and IP address) for security and reliability. Those logs relate to the page request,
              not to the contents of the files you process, which never reach the server.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold tracking-tight">Changes</h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">
              If this policy changes, the update will appear on this page. Because the source is public, you can also
              read the code to see exactly what the tools do.
            </p>
          </section>
        </div>

        <p className="mono mt-12 border-t border-line pt-6 text-[11px] uppercase tracking-wider text-ink-3">
          Last updated · December 2026
        </p>
      </div>
    </div>
  );
}
