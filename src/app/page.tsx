import Link from "next/link";
import { TOOLS } from "@/lib/tools";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-20">
      <section className="max-w-2xl">
        <p className="label mb-3">Browser hardware diagnostics</p>
        <h1 className="text-balance text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
          Find out whether it&apos;s{" "}
          <span className="text-accent">your hardware</span> or the game.
        </h1>
        <p className="mt-5 text-pretty text-[15px] leading-relaxed text-muted">
          Plug something in and test it right here. Controllers, graphics
          adapters, microphones, keyboards and mice — live readouts, real
          measurements, no install. Nothing is uploaded; every test runs locally
          in the browser.
        </p>
      </section>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((tool) => (
          <Link
            key={tool.slug}
            href={tool.href}
            className="group panel relative flex flex-col overflow-hidden p-5 transition hover:border-border-strong hover:bg-surface-2"
          >
            <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent opacity-0 transition group-hover:opacity-100" />
            <span className="mb-4 grid h-10 w-10 place-items-center rounded-lg bg-surface-2 text-accent ring-1 ring-border transition group-hover:bg-accent/12 group-hover:ring-accent/30">
              <span className="block h-5.5 w-5.5">{tool.icon}</span>
            </span>
            <h2 className="text-[15px] font-semibold tracking-tight">{tool.name}</h2>
            <p className="mt-0.5 text-[13px] text-accent/80">{tool.tagline}</p>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              {tool.description}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-faint transition group-hover:text-text">
              Open tester
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
