"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/lib/tools";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg">
      <div className="mx-auto flex max-w-7xl items-stretch gap-6 px-4 sm:px-6">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5 py-3">
          {/* A test point: crosshair inside a square pad. */}
          <span className="grid h-7 w-7 place-items-center border border-border-strong text-accent transition group-hover:border-accent">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
              <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="text-[13px] font-medium uppercase tracking-[0.16em]">
            Hardware<span className="text-muted">Probe</span>
          </span>
        </Link>

        <nav className="flex flex-1 items-stretch overflow-x-auto scrollbar-none">
          {TOOLS.map((tool) => {
            const active = pathname === tool.href;
            return (
              <Link
                key={tool.slug}
                href={tool.href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center border-b-2 px-3.5 text-[11px] font-medium uppercase tracking-[0.12em] transition ${
                  active
                    ? "border-accent text-accent"
                    : "border-transparent text-muted hover:text-text"
                }`}
              >
                {tool.short}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
