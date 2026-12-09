"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, Github, ArrowUpRight } from "lucide-react";
import { Wordmark } from "./logo";
import { CommandPalette } from "./command-palette";
import { ThemeToggle } from "./theme-toggle";
import { categories } from "@/lib/categories";
import { CategoryIcon } from "./category-icon";
import { countIn, liveTools } from "@/lib/tools";

const navCats = ["images", "pdf", "developer", "text", "data", "design"] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const total = liveTools.length;

  const isActive = (href: string) => pathname === href || pathname.startsWith(href);

  return (
    <>
      <div className="bg-ink text-bg">
        <div className="shell flex h-7 items-center justify-between gap-4">
          <p className="mono truncate text-[8.5px] uppercase tracking-[0.15em] on-ink-dim">
            A browser toolbox for small jobs
          </p>
          <p className="mono shrink-0 text-[8.5px] uppercase tracking-[0.15em] on-ink-dim">
            <span className="text-accent">●</span> {total} tools · free forever
          </p>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b-[1.5px] border-ink bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] backdrop-blur-xl">
        <div className="shell flex h-[62px] items-center gap-4">
          <Link href="/" className="shrink-0" aria-label="Kitforge home">
            <Wordmark />
          </Link>

          <nav className="ml-4 hidden items-center gap-0.5 lg:flex">
            <Link
              href="/tools/"
              className={`mono rounded-full px-2.5 py-1.5 text-[9.5px] uppercase tracking-[0.08em] transition-colors ${
                isActive("/tools") ? "bg-ink text-bg" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
              }`}
            >
              Index
            </Link>
            {navCats.map((id) => {
              const c = categories.find((x) => x.id === id)!;
              return (
                <Link
                  key={id}
                  href={`/${id}/`}
                  className={`mono rounded-full px-2.5 py-1.5 text-[9.5px] uppercase tracking-[0.08em] transition-colors ${
                    isActive(`/${id}/`) ? "bg-ink text-bg" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                  }`}
                >
                  {c.name}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <CommandPalette compact />
            <ThemeToggle />
            <a
              href="https://github.com/okashanoorofficial/kitforge"
              target="_blank"
              rel="noreferrer"
              className="hidden size-9 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink sm:flex"
              aria-label="GitHub"
            >
              <Github className="size-[15px]" />
            </a>
            <button
              onClick={() => setOpen((v) => !v)}
              className="flex size-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-2 lg:hidden"
              aria-label="Menu"
              aria-expanded={open}
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-line bg-bg lg:hidden">
            <div className="shell py-4">
              <div className="flex items-center justify-between">
                <span className="label">Jump to a shelf</span>
                <Link href="/tools/" onClick={() => setOpen(false)} className="mono text-[10px] underline underline-offset-4">
                  all tools ↗
                </Link>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-1.5">
                {categories.filter((c) => countIn(c.id) > 0).map((c) => (
                  <Link
                    key={c.id}
                    href={`/${c.id}/`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-[13px] font-medium transition-colors hover:bg-accent"
                  >
                    <CategoryIcon name={c.icon} className="size-4 text-ink-2" />
                    {c.name}
                    <span className="mono ml-auto text-[9px] text-ink-3">{countIn(c.id)}</span>
                  </Link>
                ))}
                <Link
                  href="/about/"
                  onClick={() => setOpen(false)}
                  className="col-span-2 flex items-center justify-between rounded-xl border border-ink bg-ink px-3 py-2.5 text-[13px] font-medium text-bg"
                >
                  About Kitforge
                  <ArrowUpRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
