import Link from "next/link";
import { TOOLS } from "@/lib/tools";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-16">
      {/* Rule runs the full width; the copy inside stays a readable measure. */}
      <section className="border-b border-border pb-10">
        <div className="max-w-3xl">
        <p className="label mb-4">Browser hardware diagnostics</p>
        <h1 className="text-balance text-3xl leading-tight sm:text-[40px] sm:leading-[1.15]">
          Find out whether it&apos;s{" "}
          <span className="text-accent">your hardware</span> or the game.
        </h1>
        <p className="mt-5 max-w-xl text-pretty text-[13px] leading-relaxed text-muted">
          Plug something in and test it right here. Controllers, monitors, graphics
          adapters, speakers, microphones, keyboards and mice — live readouts and real
          measurements, no install. Nothing is uploaded; every test runs locally in the
          browser.
        </p>
        </div>
      </section>

      {/* One hairline grid. Shared borders rather than separated cards. */}
      <div className="mt-10 grid border-l border-t border-border sm:grid-cols-2 xl:grid-cols-3">
        {TOOLS.map((tool, i) => (
          <Link
            key={tool.slug}
            href={tool.href}
            className="group flex flex-col border-b border-r border-border p-5 transition hover:bg-surface"
          >
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center border border-border text-muted transition group-hover:border-accent group-hover:text-accent">
                <span className="block h-4.5 w-4.5">{tool.icon}</span>
              </span>
              <span className="label">{String(i + 1).padStart(2, "0")}</span>
            </div>

            <h2 className="mt-4 text-[13px] font-medium uppercase tracking-[0.12em] transition group-hover:text-accent">
              {tool.name}
            </h2>
            <p className="mt-1 text-[11px] text-faint">{tool.tagline}</p>
            <p className="mt-3 flex-1 text-[12px] leading-relaxed text-muted">
              {tool.description}
            </p>

            <span className="mt-5 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-faint transition group-hover:text-text">
              Open
              <span className="h-px w-6 bg-border-strong transition group-hover:w-10 group-hover:bg-accent" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
