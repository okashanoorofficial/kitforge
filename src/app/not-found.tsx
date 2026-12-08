import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="shell flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="label">404</p>
      <h1 className="display mt-3 text-[clamp(40px,7vw,64px)] leading-none">Nothing here.</h1>
      <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-ink-2">
        This page moved, or the tool you wanted has not been built yet. Try the directory — there are a few hundred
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
