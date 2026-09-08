import Link from "next/link";
import { TOOLS } from "@/lib/tools";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="max-w-2xl border-b border-border pb-10">
        <p className="label mb-4">Error 404</p>
        <h1 className="text-3xl leading-tight sm:text-[40px] sm:leading-[1.15]">
          <span className="text-accent">No signal</span> on that route.
        </h1>
        <p className="mt-5 text-[13px] leading-relaxed text-muted">
          Nothing is served at this address. The probe is fine — the address is not.
          Every tester lives under its own path; pick one below.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 border border-border-strong px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-text transition hover:border-accent hover:text-accent"
        >
          Back to the index
        </Link>
      </div>

      <div className="mt-10 grid border-l border-t border-border sm:grid-cols-2 xl:grid-cols-3">
        {TOOLS.map((tool) => (
          <Link
            key={tool.slug}
            href={tool.href}
            className="group flex items-center gap-3 border-b border-r border-border p-4 transition hover:bg-surface"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center border border-border text-muted transition group-hover:border-accent group-hover:text-accent">
              <span className="block h-4.5 w-4.5">{tool.icon}</span>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-medium uppercase tracking-[0.12em] transition group-hover:text-accent">
                {tool.name}
              </span>
              <span className="block truncate text-[11px] text-faint">{tool.href}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
