import type { ReactNode } from "react";

export function ToolPage({
  title,
  accent,
  tagline,
  icon,
  children,
}: {
  title: string;
  accent: string;
  tagline: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex items-center gap-3 border-b border-border pb-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center border border-border text-accent">
          <span className="block h-5 w-5">{icon}</span>
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-medium uppercase tracking-[0.14em]">
            {title} <span className="text-muted">{accent}</span>
          </h1>
          <p className="text-[11px] text-faint">{tagline}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
