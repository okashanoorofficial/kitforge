import Link from "next/link";
import { Logo } from "./logo";
import { categories } from "@/lib/categories";
import { countIn } from "@/lib/tools";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="shell py-12">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <div className="flex items-center gap-2">
              <Logo size={26} />
              <span className="text-[15px] font-extrabold tracking-[-0.02em]">kitforge</span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-ink-3">
              A fast, private toolbox for files, images, PDFs, data and code. Everything runs in your browser —
              nothing is uploaded.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div>
              <div className="label mb-3">Browse</div>
              <ul className="space-y-2 text-[13px]">
                {categories.filter((c) => countIn(c.id) > 0).slice(0, 6).map((c) => (
                  <li key={c.id}><Link href={`/${c.id}/`} className="text-ink-2 hover:text-ink">{c.name}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <div className="label mb-3">More</div>
              <ul className="space-y-2 text-[13px]">
                {categories.filter((c) => countIn(c.id) > 0).slice(6).map((c) => (
                  <li key={c.id}><Link href={`/${c.id}/`} className="text-ink-2 hover:text-ink">{c.name}</Link></li>
                ))}
                <li><Link href="/tools/" className="text-ink-2 hover:text-ink">All tools</Link></li>
              </ul>
            </div>
            <div>
              <div className="label mb-3">Site</div>
              <ul className="space-y-2 text-[13px]">
                <li><Link href="/about/" className="text-ink-2 hover:text-ink">About</Link></li>
                <li><Link href="/privacy/" className="text-ink-2 hover:text-ink">Privacy</Link></li>
                <li><a href="https://github.com/okashanoorofficial/kitforge" target="_blank" rel="noreferrer" className="text-ink-2 hover:text-ink">Source</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-5 text-[12px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Kitforge. Built by a person, not a dashboard.</p>
          <p className="mono text-[11px]">Files stay on your device · No account · No watermark</p>
        </div>
      </div>
    </footer>
  );
}
