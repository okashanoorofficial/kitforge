"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Github } from "lucide-react";
import { Wordmark } from "./logo";
import { CommandPalette } from "./command-palette";
import { ThemeToggle } from "./theme-toggle";
import { categories } from "@/lib/categories";
import { CategoryIcon } from "./category-icon";
import { countIn } from "@/lib/tools";

const navCats = ["images", "pdf", "developer", "text", "design", "utilities"] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-xl">
      <div className="shell flex h-14 items-center gap-3">
        <Link href="/" className="shrink-0" aria-label="Kitforge home">
          <Wordmark />
        </Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex">
          <Link href="/tools/" className="btn btn-ghost btn-sm">All tools</Link>
          {navCats.map((id) => {
            const c = categories.find((x) => x.id === id)!;
            return (
              <Link key={id} href={`/${id}/`} className="btn btn-ghost btn-sm">
                {c.name}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <CommandPalette compact />
          <a href="https://github.com/okashanoorofficial/kitforge" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm !px-2.5" aria-label="GitHub">
            <Github className="size-4" />
          </a>
          <ThemeToggle />
          <button onClick={() => setOpen((v) => !v)} className="btn btn-ghost btn-sm !px-2.5 lg:hidden" aria-label="Menu">
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-bg lg:hidden">
          <div className="shell grid grid-cols-2 gap-1.5 py-3">
            <Link href="/tools/" onClick={() => setOpen(false)} className="col-span-2 flex items-center justify-between rounded-md border border-line px-3 py-2.5 text-sm font-semibold">
              All tools <span className="mono text-[11px] text-ink-3">{categories.reduce((n, c) => n + countIn(c.id), 0)}</span>
            </Link>
            {categories.filter((c) => countIn(c.id) > 0).map((c) => (
              <Link key={c.id} href={`/${c.id}/`} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-md border border-line px-3 py-2.5 text-[13px] font-medium">
                <CategoryIcon name={c.icon} className="size-4" />
                {c.name}
                <span className="mono ml-auto text-[10px] text-ink-3">{countIn(c.id)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
