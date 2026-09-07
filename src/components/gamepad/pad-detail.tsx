"use client";

import { useMemo, useState } from "react";
import type { PadButton, PadSnapshot } from "@/hooks/use-gamepads";
import { useEverPressed } from "@/hooks/use-ever-pressed";
import { axisLabel, buttonLabel, TRIGGER_INDICES } from "@/lib/gamepad-db";
import { Button, Meter, Notice, Panel, Stat } from "@/components/ui";
import { ButtonGrid, TriggerBar } from "./button-grid";
import { ControllerDiagram } from "./controller-diagram";
import { StickPanel } from "./stick-panel";
import { VibrationPanel } from "./vibration-panel";

type Range = { min: number; max: number };

type TrackedRanges = { key: string; ranges: Record<number, Range> };

/**
 * Widens each trigger's seen range, returning the same object when nothing
 * moved. Folded during render for the same reason as the button check: the pad
 * is polled every frame, so an effect would double the render count.
 */
function foldRanges(
  state: TrackedRanges,
  key: string,
  buttons: readonly PadButton[],
): TrackedRanges {
  if (state.key !== key) return { key, ranges: {} };

  let changed = false;
  const ranges = { ...state.ranges };
  for (const i of TRIGGER_INDICES) {
    const value = buttons[i]?.value;
    if (value === undefined) continue;
    const current = ranges[i];
    if (!current) {
      ranges[i] = { min: value, max: value };
      changed = true;
    } else if (value < current.min || value > current.max) {
      ranges[i] = { min: Math.min(current.min, value), max: Math.max(current.max, value) };
      changed = true;
    }
  }

  return changed ? { key, ranges } : state;
}

/** Tracks the travel actually seen on each analog trigger. */
function useTriggerRanges(buttons: readonly PadButton[], key: string) {
  const [state, setState] = useState<TrackedRanges>(() => ({ key, ranges: {} }));
  const next = foldRanges(state, key, buttons);
  if (next !== state) setState(next);
  return next.ranges;
}

/**
 * One card holds the whole pad: identity, every button, both sticks and the
 * live diagram. Splitting them across panels pushed the sticks below the fold,
 * and the point of the tool is watching all of it react at once.
 */
export function PadDetail({
  pad,
  getLivePad,
}: {
  pad: PadSnapshot;
  getLivePad: (index: number) => Gamepad | null;
}) {
  const { info } = pad;
  const standard = info.declaredStandard && pad.mapping === "standard";
  const identity = `${pad.index}:${pad.id}`;

  const { seen, reset, count } = useEverPressed(identity, pad.buttons);
  const triggerRanges = useTriggerRanges(pad.buttons, identity);

  const untested = useMemo(
    () =>
      pad.buttons
        .map((_, i) => i)
        .filter((i) => !seen[i])
        .map((i) => (standard ? buttonLabel(i, info.brand) : `B${i}`)),
    [pad.buttons, seen, standard, info.brand],
  );

  const hasSticks = standard && pad.axes.length >= 4;

  return (
    <div className="space-y-4">
      {!standard && (
        <Notice tone="warn" title="Non-standard mapping">
          The browser could not map this device to the standard layout, so button numbers
          and the diagram may not match the physical pad. Raw indices below are still exact.
        </Notice>
      )}

      <section className="panel overflow-hidden">
        {/* Identity */}
        <header className="flex flex-wrap items-start gap-x-8 gap-y-4 border-b border-border px-4 py-4">
          <div className="w-full min-w-0 lg:w-auto lg:flex-1">
            <h2 className="truncate text-xl font-semibold tracking-tight">{info.friendlyName}</h2>
            <p className="mt-0.5 truncate text-xs text-faint" title={pad.id}>
              {pad.id}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-7 gap-y-3">
            <Stat label="Slot" value={pad.index} />
            <Stat label="Connected" value={pad.connected ? "Yes" : "No"} tone={pad.connected ? "good" : "bad"} />
            <Stat label="Mapping" value={pad.mapping} tone={standard ? "good" : "warn"} />
            <Stat label="Vibration" value={pad.hasVibration ? "Yes" : "No"} tone={pad.hasVibration ? "good" : "default"} />
            <Stat label="Vendor" value={info.vendorId ? `${info.vendorId}${info.vendorName ? ` · ${info.vendorName}` : ""}` : "Unknown"} />
            <Stat label="Product" value={info.productId ?? "Unknown"} />
            <Stat label="Buttons" value={pad.buttons.length} />
            <Stat label="Axes" value={pad.axes.length} />
            <Stat label="Timestamp" value={pad.timestamp.toFixed(0)} />
          </div>
        </header>

        <div className="grid gap-5 p-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
          {/* Buttons and sticks */}
          <div className="min-w-0">
            <div className="mb-2.5 flex items-baseline justify-between gap-3">
              <div>
                <h3 className="text-[13px] font-semibold tracking-tight">Buttons</h3>
                <p className="text-xs text-faint">
                  {count} of {pad.buttons.length} pressed at least once
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={reset}>
                Reset check
              </Button>
            </div>

            <ButtonGrid buttons={pad.buttons} brand={info.brand} standard={standard} seen={seen} />

            <div className="mt-3">
              <Meter value={pad.buttons.length ? count / pad.buttons.length : 0} tone={untested.length ? "accent" : "good"} />
              <p className="mt-1.5 text-xs leading-relaxed text-faint">
                {untested.length === 0
                  ? "Every button has registered at least once."
                  : `Not yet pressed: ${untested.join(", ")}`}
              </p>
            </div>

            {hasSticks && (
              <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
                <StickPanel
                  label={axisLabel(0).replace(" X", "")}
                  x={pad.axes[0]}
                  y={pad.axes[1]}
                  axisIndexX={0}
                  axisIndexY={1}
                />
                <StickPanel
                  label={axisLabel(2).replace(" X", "")}
                  x={pad.axes[2]}
                  y={pad.axes[3]}
                  axisIndexX={2}
                  axisIndexY={3}
                />
              </div>
            )}
          </div>

          {/* Live diagram and triggers */}
          <div className="flex min-w-0 flex-col items-center gap-4 xl:border-l xl:border-border xl:pl-5">
            <ControllerDiagram buttons={pad.buttons} axes={pad.axes} brand={info.brand} />
            {standard && (
              <div className="flex gap-8">
                <TriggerBar
                  label={buttonLabel(6, info.brand)}
                  value={pad.buttons[6]?.value ?? 0}
                  pressed={Boolean(pad.buttons[6]?.pressed)}
                  range={triggerRanges[6] ?? null}
                />
                <TriggerBar
                  label={buttonLabel(7, info.brand)}
                  value={pad.buttons[7]?.value ?? 0}
                  pressed={Boolean(pad.buttons[7]?.pressed)}
                  range={triggerRanges[7] ?? null}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {(!standard || pad.axes.length > 4) && (
        <Panel title="Raw axes" subtitle="Every axis the device reports, in order">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {pad.axes.map((value, i) => (
              <div key={i}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-muted">Axis {i}</span>
                  <span className={`readout text-[13px] ${Math.abs(value) > 0.02 ? "text-text" : "text-faint"}`}>
                    {value >= 0 ? "+" : ""}
                    {value.toFixed(5)}
                  </span>
                </div>
                <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-border-strong" />
                  <div
                    className="absolute inset-y-0 rounded-full bg-accent transition-[width,left] duration-75"
                    style={{
                      left: value >= 0 ? "50%" : `${50 - Math.abs(value) * 50}%`,
                      width: `${Math.abs(value) * 50}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Vibration" subtitle="Drive each motor to find a dead one">
        <VibrationPanel getLivePad={getLivePad} padIndex={pad.index} supported={pad.hasVibration} />
      </Panel>
    </div>
  );
}
