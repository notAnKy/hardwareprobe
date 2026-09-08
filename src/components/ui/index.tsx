"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`panel flex flex-col ${className}`}>
      {(title || action) && (
        <header className="flex items-center gap-3 border-b border-border px-4 py-2.5">
          <div className="min-w-0 flex-1">
            {title && (
              <h2 className="text-[11px] font-medium uppercase tracking-[0.14em]">{title}</h2>
            )}
            {subtitle && <p className="mt-0.5 text-[11px] text-faint">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={`flex-1 p-4 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

export type Tone = "default" | "good" | "warn" | "bad" | "accent";

const TONE_TEXT: Record<Tone, string> = {
  default: "text-text",
  good: "text-good",
  warn: "text-warn",
  bad: "text-bad",
  accent: "text-accent",
};

export function Stat({
  label,
  value,
  tone = "default",
  mono = true,
  title,
}: {
  label: string;
  value: ReactNode;
  tone?: Tone;
  mono?: boolean;
  title?: string;
}) {
  return (
    <div className="min-w-0" title={title}>
      <div className="label">{label}</div>
      <div
        className={`readout mt-0.5 truncate text-[14px] ${TONE_TEXT[tone]} ${mono ? "" : "font-sans"}`}
      >
        {value}
      </div>
    </div>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
};

// Bordered, flat, uppercase. Primary is the only filled shape on the page.
const VARIANTS: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "border border-accent bg-accent text-black hover:bg-accent/85 disabled:border-border-strong disabled:bg-transparent disabled:text-faint",
  secondary:
    "border border-border-strong text-text hover:border-accent hover:text-accent disabled:border-border disabled:text-faint",
  ghost:
    "border border-transparent text-muted hover:border-border-strong hover:text-text disabled:text-faint",
  danger: "border border-bad/60 text-bad hover:bg-bad/10 disabled:border-border disabled:text-faint",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 font-medium uppercase tracking-[0.1em] transition disabled:cursor-not-allowed ${
        size === "sm" ? "px-2 py-1 text-[10px]" : "px-3 py-1.5 text-[11px]"
      } ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      title={hint}
      className="group inline-flex items-center gap-2 text-left text-[11px] text-muted transition hover:text-text"
    >
      {/* A two-cell switch rather than a pill: reads as a physical toggle. */}
      <span
        className={`flex h-4 w-8 shrink-0 border transition ${
          checked ? "border-accent" : "border-border-strong"
        }`}
      >
        <span className={`h-full w-1/2 transition ${checked ? "" : "bg-border-strong"}`} />
        <span className={`h-full w-1/2 transition ${checked ? "bg-accent" : ""}`} />
      </span>
      <span className={checked ? "text-text" : undefined}>{label}</span>
    </button>
  );
}

export function Notice({
  tone = "default",
  title,
  children,
  action,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  // A left bar carries the tone; the box itself stays a hairline like everything else.
  const bar: Record<Tone, string> = {
    default: "border-l-border-strong",
    good: "border-l-good",
    warn: "border-l-warn",
    bad: "border-l-bad",
    accent: "border-l-accent",
  };
  return (
    <div
      className={`flex flex-wrap items-center gap-3 border border-border border-l-2 bg-surface px-4 py-2.5 ${bar[tone]}`}
    >
      <div className="min-w-0 flex-1">
        {title && (
          <p className={`text-[11px] font-medium uppercase tracking-[0.12em] ${TONE_TEXT[tone]}`}>
            {title}
          </p>
        )}
        {children && <div className="text-[12px] leading-relaxed text-muted">{children}</div>}
      </div>
      {action}
    </div>
  );
}

/** Horizontal 0..1 meter used for triggers, levels and load bars. */
export function Meter({
  value,
  tone = "accent",
  height = "h-1.5",
}: {
  value: number;
  tone?: Tone;
  height?: string;
}) {
  const bg: Record<Tone, string> = {
    default: "bg-muted",
    good: "bg-good",
    warn: "bg-warn",
    bad: "bg-bad",
    accent: "bg-accent",
  };
  return (
    <div className={`w-full overflow-hidden bg-surface-3 ${height}`}>
      <div
        className={`h-full transition-[width] duration-75 ${bg[tone]}`}
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  format,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`block ${disabled ? "opacity-40" : ""}`}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="label">{label}</span>
        <span className="readout text-[11px] text-text">
          {format ? format(value) : value.toFixed(2)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 h-1 w-full cursor-pointer appearance-none bg-surface-3 accent-accent disabled:cursor-not-allowed"
      />
    </label>
  );
}
