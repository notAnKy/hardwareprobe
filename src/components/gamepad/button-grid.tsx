"use client";

import { memo } from "react";
import type { PadButton } from "@/hooks/use-gamepads";
import { buttonLabel, type PadBrand } from "@/lib/gamepad-db";

const ButtonCell = memo(function ButtonCell({
  index,
  button,
  brand,
  standard,
  seen,
}: {
  index: number;
  button: PadButton;
  brand: PadBrand;
  standard: boolean;
  seen: boolean;
}) {
  const { pressed, touched, value } = button;
  const analog = value > 0 && value < 1;

  return (
    <div
      className={`relative overflow-hidden rounded-lg border px-2 py-1.5 transition-colors duration-75 ${
        pressed
          ? "border-accent bg-accent/18"
          : seen
            ? "border-good/25 bg-surface-2"
            : "border-border bg-surface-2"
      }`}
    >
      {analog && (
        <span
          className="absolute inset-y-0 left-0 bg-accent/15"
          style={{ width: `${value * 100}%` }}
        />
      )}
      <div className="relative flex items-baseline justify-between gap-1">
        <span className={`text-[10px] font-semibold ${pressed ? "text-accent" : "text-faint"}`}>
          B{index}
        </span>
        {seen && !pressed && (
          <svg viewBox="0 0 16 16" className="h-2.5 w-2.5 text-good" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m3 8.5 3.5 3.5L13 4.5" />
          </svg>
        )}
        {touched && !pressed && <span className="text-[10px] text-violet">touch</span>}
      </div>
      <div className="relative mt-0.5 truncate text-[11px] font-medium text-muted">
        {standard ? buttonLabel(index, brand) : "—"}
      </div>
      <div
        className={`readout relative text-[13px] font-medium tabular-nums ${
          pressed ? "text-accent" : value > 0 ? "text-text" : "text-faint"
        }`}
      >
        {value.toFixed(2)}
      </div>
    </div>
  );
});

export function ButtonGrid({
  buttons,
  brand,
  standard,
  seen,
}: {
  buttons: readonly PadButton[];
  brand: PadBrand;
  standard: boolean;
  seen: boolean[];
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 2xl:grid-cols-9">
      {buttons.map((button, i) => (
        <ButtonCell
          key={i}
          index={i}
          button={button}
          brand={brand}
          standard={standard}
          seen={Boolean(seen[i])}
        />
      ))}
    </div>
  );
}

/** Vertical travel bar for an analog trigger, with the range seen so far. */
export function TriggerBar({
  label,
  value,
  pressed,
  range,
}: {
  label: string;
  value: number;
  pressed: boolean;
  range: { min: number; max: number } | null;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-40 w-12 overflow-hidden rounded-lg bg-surface-3 ring-1 ring-border">
        {range && range.max > 0 && (
          <div
            className="absolute inset-x-0 border-y border-dashed border-warn/50 bg-warn/8"
            style={{
              bottom: `${range.min * 100}%`,
              height: `${Math.max(0, range.max - range.min) * 100}%`,
            }}
          />
        )}
        <div
          className={`absolute inset-x-0 bottom-0 transition-[height] duration-75 ${
            pressed ? "bg-accent" : "bg-accent/60"
          }`}
          style={{ height: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        />
      </div>
      <div className="text-center">
        <div className="text-[11px] font-medium text-muted">{label}</div>
        <div className={`readout text-[13px] font-medium ${value > 0 ? "text-text" : "text-faint"}`}>
          {value.toFixed(3)}
        </div>
      </div>
    </div>
  );
}
