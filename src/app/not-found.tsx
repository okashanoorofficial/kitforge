import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { PixelCat } from "@/components/motifs";

export default function NotFound() {
  return (
    <div className="shell flex min-h-[65vh] flex-col items-center justify-center py-20 text-center">
      <p className="mono rounded-full border border-line-strong px-3 py-1.5 text-[8.5px] uppercase tracking-[0.14em] text-ink-3">
        Error / 404
      </p>
      <h1 className="display mt-5 text-[clamp(64px,12vw,140px)] leading-[0.8] tracking-[-0.03em]">
        Nothing <em>here.</em>
      </h1>
      <PixelCat className="mt-6 w-24 text-ink-3" label="" />
      <p className="mt-6 max-w-sm text-[13.5px] leading-relaxed text-ink-2">
        This page moved, or the tool you wanted has not been built yet. Try the index — there are a few hundred
        things to do instead.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Link href="/tools/" className="btn btn-accent">
          <Search className="size-4" /> Browse tools
        </Link>
        <Link href="/" className="btn">
          <ArrowLeft className="size-4" /> Home
        </Link>
      </div>
    </div>
  );
}
