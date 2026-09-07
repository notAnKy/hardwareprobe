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
        <header className="flex items-start gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0 flex-1">
            {title && <h2 className="text-[13px] font-semibold tracking-tight">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-faint">{subtitle}</p>}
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
        className={`mt-0.5 truncate text-[15px] font-medium ${TONE_TEXT[tone]} ${
          mono ? "readout" : ""
        }`}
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

const VARIANTS: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-accent text-white hover:bg-accent/90 disabled:bg-accent/40 disabled:text-white/70",
  secondary:
    "bg-surface-2 text-text ring-1 ring-border-strong hover:bg-surface-3 disabled:text-faint",
  ghost: "text-muted hover:bg-surface-2 hover:text-text disabled:text-faint",
  danger: "bg-bad/15 text-bad ring-1 ring-bad/30 hover:bg-bad/25",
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
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:cursor-not-allowed ${
        size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-[13px]"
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
      className="group inline-flex items-center gap-2.5 text-left text-[13px] font-medium text-muted transition hover:text-text"
    >
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${
          checked ? "bg-accent" : "bg-surface-3 ring-1 ring-border-strong"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? "left-4.5" : "left-0.5"
          }`}
        />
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
  const ring: Record<Tone, string> = {
    default: "border-border bg-surface",
    good: "border-good/30 bg-good/8",
    warn: "border-warn/30 bg-warn/8",
    bad: "border-bad/30 bg-bad/8",
    accent: "border-accent/30 bg-accent/8",
  };
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 ${ring[tone]}`}>
      <div className="min-w-0 flex-1">
        {title && <p className={`text-[13px] font-semibold ${TONE_TEXT[tone]}`}>{title}</p>}
        {children && <div className="text-[13px] text-muted">{children}</div>}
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
    <div className={`w-full overflow-hidden rounded-full bg-surface-3 ${height}`}>
      <div
        className={`h-full rounded-full transition-[width] duration-75 ${bg[tone]}`}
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
    <label className={`block ${disabled ? "opacity-50" : ""}`}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span className="readout text-xs text-text">{format ? format(value) : value.toFixed(2)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-surface-3 accent-accent disabled:cursor-not-allowed"
      />
    </label>
  );
}
