"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/lib/tools";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5 shrink-0">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/12 text-accent ring-1 ring-accent/25 transition group-hover:bg-accent/20">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 2.5 3.5 7v10L12 21.5 20.5 17V7Z" />
              <path d="M12 12 3.5 7M12 12v9.5M12 12l8.5-5" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight">
            Hardware<span className="text-muted">Tester</span>
          </span>
        </Link>

        <nav className="-mx-1 flex flex-1 items-center gap-0.5 overflow-x-auto scrollbar-none">
          {TOOLS.map((tool) => {
            const active = pathname === tool.href;
            return (
              <Link
                key={tool.slug}
                href={tool.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                  active
                    ? "bg-surface-2 text-text ring-1 ring-border-strong"
                    : "text-muted hover:bg-surface hover:text-text"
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
