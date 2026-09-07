"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDprCanvas } from "@/hooks/use-canvas";
import { useThemeColors, withAlpha } from "@/lib/theme";
import {
  analyzeCircularity,
  analyzeRest,
  driftVerdict,
  EMPTY_CIRCULARITY,
  EMPTY_REST,
  type CircularityStats,
  type RestStats,
  type StickSample,
} from "@/lib/stick-analysis";
import { Button, Meter, Toggle } from "@/components/ui";

const MAX_POINTS = 8000;
/** Frames between stat recomputes; 6 is ~10 updates a second at 60fps. */
const STATS_EVERY = 6;

type Mode = "off" | "circularity" | "drift";

function StickCanvas({
  x,
  y,
  mode,
  resetKey,
  onCircularity,
  onRest,
}: {
  x: number;
  y: number;
  mode: Mode;
  resetKey: number;
  onCircularity: (s: CircularityStats) => void;
  onRest: (s: RestStats) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const points = useRef<StickSample[]>([]);
  const frame = useRef(0);
  const colors = useThemeColors();

  useEffect(() => {
    points.current = [];
    frame.current = 0;
    onCircularity(EMPTY_CIRCULARITY);
    onRest(EMPTY_REST);
  }, [resetKey, onCircularity, onRest]);

  // Deliberately not memoised: useDprCanvas keeps the draw function in a ref it
  // refreshes after every commit, so a fresh closure each render is exactly what
  // carries the latest stick position into the next frame.
  useDprCanvas(ref, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) / 2 - 10;

    if (mode !== "off") {
      const buf = points.current;
      buf.push({ x, y });
      if (buf.length > MAX_POINTS) buf.splice(0, buf.length - MAX_POINTS);
      if (++frame.current % STATS_EVERY === 0) {
        if (mode === "circularity") onCircularity(analyzeCircularity(buf));
        else onRest(analyzeRest(buf));
      }
    }

    ctx.clearRect(0, 0, w, h);

    // Axis limit square: the stick can report values outside the circle.
    ctx.strokeStyle = withAlpha(colors.border, 0.75);
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
    ctx.setLineDash([]);

    ctx.strokeStyle = colors["border-strong"];
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = withAlpha(colors.border, 0.9);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    const trace = points.current;
    if (mode !== "off" && trace.length > 1) {
      ctx.strokeStyle = withAlpha(mode === "drift" ? colors.warn : colors.accent, 0.55);
      ctx.lineWidth = 1.25;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(cx + trace[0].x * r, cy + trace[0].y * r);
      for (let i = 1; i < trace.length; i++) {
        ctx.lineTo(cx + trace[i].x * r, cy + trace[i].y * r);
      }
      ctx.stroke();
    }

    const dx = cx + x * r;
    const dy = cy + y * r;
    const hot = Math.hypot(x, y) > 0.08;

    ctx.strokeStyle = withAlpha(colors.accent, 0.5);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(dx, dy);
    ctx.stroke();

    ctx.fillStyle = withAlpha(colors.accent, 0.18);
    ctx.beginPath();
    ctx.arc(dx, dy, hot ? 11 : 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hot ? colors.accent : colors.muted;
    ctx.beginPath();
    ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  return <canvas ref={ref} className="h-full w-full" />;
}

export function StickPanel({
  label,
  x,
  y,
  axisIndexX,
  axisIndexY,
}: {
  label: string;
  x: number;
  y: number;
  axisIndexX: number;
  axisIndexY: number;
}) {
  const [mode, setMode] = useState<Mode>("off");
  const [resetKey, setResetKey] = useState(0);
  const [circ, setCirc] = useState<CircularityStats>(EMPTY_CIRCULARITY);
  const [rest, setRest] = useState<RestStats>(EMPTY_REST);

  const magnitude = Math.hypot(x, y);
  const angle = magnitude < 0.02 ? 0 : (Math.atan2(-y, x) * 180) / Math.PI;
  const drift = useMemo(() => driftVerdict(rest.maxDrift), [rest.maxDrift]);

  const setModeAndReset = (next: Mode) => {
    setMode(next);
    setResetKey((k) => k + 1);
  };

  return (
    <div className="panel flex flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <h3 className="flex-1 text-[13px] font-semibold tracking-tight">{label}</h3>
        <span className="readout text-xs text-faint">
          {magnitude.toFixed(3)} @ {angle >= 0 ? angle.toFixed(0) : (angle + 360).toFixed(0)}&deg;
        </span>
      </header>

      <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
        <div className="mx-auto aspect-square w-full max-w-[200px]">
          <StickCanvas
            x={x}
            y={y}
            mode={mode}
            resetKey={resetKey}
            onCircularity={setCirc}
            onRest={setRest}
          />
        </div>

        <div className="flex flex-col gap-3">
          <AxisRow label={`Axis ${axisIndexX}`} sub="Horizontal" value={x} />
          <AxisRow label={`Axis ${axisIndexY}`} sub="Vertical" value={y} />

          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
            <Toggle
              checked={mode === "circularity"}
              onChange={(on) => setModeAndReset(on ? "circularity" : "off")}
              label="Circularity"
              hint="Roll the stick around the outer edge a few times"
            />
            <Toggle
              checked={mode === "drift"}
              onChange={(on) => setModeAndReset(on ? "drift" : "off")}
              label="Drift"
              hint="Let go of the stick and leave it alone"
            />
            {mode !== "off" && (
              <Button size="sm" variant="ghost" onClick={() => setResetKey((k) => k + 1)}>
                Clear
              </Button>
            )}
          </div>

          {mode === "circularity" && <CircularityReadout stats={circ} />}
          {mode === "drift" && <DriftReadout stats={rest} verdict={drift} />}
        </div>
      </div>
    </div>
  );
}

function AxisRow({ label, sub, value }: { label: string; sub: string; value: number }) {
  // Axes run -1..1; the meter shows deflection from centre in either direction.
  const pct = Math.abs(value);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-muted">
          {label} <span className="text-faint">{sub}</span>
        </span>
        <span
          className={`readout text-[13px] font-medium ${
            pct > 0.02 ? "text-text" : "text-faint"
          }`}
        >
          {value >= 0 ? "+" : ""}
          {value.toFixed(5)}
        </span>
      </div>
      <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div className="absolute inset-y-0 left-1/2 w-px bg-border-strong" />
        <div
          className="absolute inset-y-0 rounded-full bg-accent transition-[width,left] duration-75"
          style={{
            left: value >= 0 ? "50%" : `${50 - pct * 50}%`,
            width: `${pct * 50}%`,
          }}
        />
      </div>
    </div>
  );
}

function CircularityReadout({ stats }: { stats: CircularityStats }) {
  const enough = stats.coverage > 0.85;
  const tone = !enough ? "text-muted" : stats.deviation < 0.1 ? "text-good" : stats.deviation < 0.2 ? "text-warn" : "text-bad";

  return (
    <div className="rounded-lg bg-surface-2 p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="label">Roundness</span>
        <span className={`readout text-lg font-semibold ${tone}`}>
          {enough ? `${stats.score}%` : "--"}
        </span>
      </div>
      <Meter value={stats.coverage} tone={enough ? "good" : "accent"} />
      <p className="mt-2 text-xs text-faint">
        {enough
          ? `Reach varies ${(stats.deviation * 100).toFixed(1)}% between ${stats.minRadius.toFixed(3)} and ${stats.maxRadius.toFixed(3)}.`
          : `Roll the stick fully around the edge. ${Math.round(stats.coverage * 100)}% of directions covered.`}
      </p>
      {stats.overshoot > 0.005 && (
        <p className="mt-1 text-xs text-warn">
          Reported {(1 + stats.overshoot).toFixed(3)} at full deflection, past the 1.000 limit.
        </p>
      )}
    </div>
  );
}

function DriftReadout({
  stats,
  verdict,
}: {
  stats: RestStats;
  verdict: { label: string; tone: "good" | "warn" | "bad" };
}) {
  const toneClass = { good: "text-good", warn: "text-warn", bad: "text-bad" }[verdict.tone];
  return (
    <div className="rounded-lg bg-surface-2 p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="label">Resting drift</span>
        <span className={`readout text-lg font-semibold ${toneClass}`}>
          {stats.samples > 0 ? stats.maxDrift.toFixed(4) : "--"}
        </span>
      </div>
      <p className="text-xs text-faint">
        {stats.samples > 30
          ? `${verdict.label}. Parks at ${stats.centerX >= 0 ? "+" : ""}${stats.centerX.toFixed(4)}, ${stats.centerY >= 0 ? "+" : ""}${stats.centerY.toFixed(4)} over ${stats.samples} samples.`
          : "Take your hands off the stick and leave it still."}
      </p>
    </div>
  );
}
