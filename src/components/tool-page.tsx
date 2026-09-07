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
      <div className="mb-6 flex items-center gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-accent ring-1 ring-border">
          <span className="block h-6 w-6">{icon}</span>
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
            {title}
            <span className="text-muted">{accent}</span>
          </h1>
          <p className="text-[13px] text-faint">{tagline}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
