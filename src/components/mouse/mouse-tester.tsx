"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Notice, Panel, Stat, Toggle } from "@/components/ui";
import { useThemeColors, withAlpha } from "@/lib/theme";

const BUTTON_NAMES = ["Left", "Middle", "Right", "Back", "Forward"] as const;

type ButtonStats = {
  clicks: number;
  /** Press-release pairs shorter than a human click, i.e. switch chatter. */
  bounces: number;
  lastDownAt: number;
  shortestMs: number | null;
};

const emptyButtonStats = (): ButtonStats => ({
  clicks: 0,
  bounces: 0,
  lastDownAt: 0,
  shortestMs: null,
});

/**
 * A deliberate click holds for 40 ms or more; switch chatter shows up as pulses
 * of a few milliseconds. 15 ms sits between the two without flagging the
 * fastest real clicks.
 */
const BOUNCE_MS = 15;
/** Two separate presses closer together than this are a double-click fault. */
const RETRIGGER_MS = 60;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

export function MouseTester() {
  const [down, setDown] = useState<Set<number>>(new Set());
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const [stats, setStats] = useState<ButtonStats[]>(() => BUTTON_NAMES.map(emptyButtonStats));
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [movement, setMovement] = useState({ x: 0, y: 0 });
  const [distance, setDistance] = useState(0);
  const [wheel, setWheel] = useState({ x: 0, y: 0, z: 0, mode: 0, ticks: 0, totalY: 0 });
  const [rateHz, setRateHz] = useState<number | null>(null);
  const [rateSamples, setRateSamples] = useState(0);
  const [blockContextMenu, setBlockContextMenu] = useState(true);
  const [locked, setLocked] = useState(false);

  const padRef = useRef<HTMLCanvasElement>(null);
  const trail = useRef<{ x: number; y: number }[]>([]);
  const intervals = useRef<number[]>([]);
  const lastMoveAt = useRef(0);
  const colors = useThemeColors();

  /** Redraws the trail. Called from the move handler, so it needs no rAF. */
  const drawTrail = useCallback(() => {
    const canvas = padRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const points = trail.current;
    if (points.length > 1) {
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      for (let i = 1; i < points.length; i++) {
        // Older segments fade out, so the direction of travel is readable.
        const age = i / points.length;
        ctx.strokeStyle = withAlpha(colors.accent, age * 0.9);
        ctx.lineWidth = 1 + age * 2;
        ctx.beginPath();
        ctx.moveTo(points[i - 1].x, points[i - 1].y);
        ctx.lineTo(points[i].x, points[i].y);
        ctx.stroke();
      }
      const tip = points[points.length - 1];
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [colors]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const b = e.button;
      setDown((prev) => new Set(prev).add(b));
      setSeen((prev) => new Set(prev).add(b));
      setStats((prev) => {
        const next = prev.slice();
        const s = next[b] ? { ...next[b] } : emptyButtonStats();
        const gap = s.lastDownAt ? e.timeStamp - s.lastDownAt : Infinity;
        if (gap < RETRIGGER_MS) s.bounces++;
        s.lastDownAt = e.timeStamp;
        if (next[b]) next[b] = s;
        return next;
      });
    };

    const onUp = (e: PointerEvent) => {
      const b = e.button;
      setDown((prev) => {
        const next = new Set(prev);
        next.delete(b);
        return next;
      });
      setStats((prev) => {
        const next = prev.slice();
        if (!next[b]) return prev;
        const s = { ...next[b] };
        s.clicks++;
        const held = e.timeStamp - s.lastDownAt;
        if (held >= 0 && (s.shortestMs === null || held < s.shortestMs)) s.shortestMs = held;
        if (held >= 0 && held < BOUNCE_MS) s.bounces++;
        next[b] = s;
        return next;
      });
    };

    const onMove = (e: PointerEvent) => {
      // Coalesced events carry every sample the device sent between frames, so
      // they reveal the true report rate even when rendering is capped at 60Hz.
      const samples =
        typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
      const stamps = samples.length > 1 ? samples.map((s) => s.timeStamp) : [e.timeStamp];

      let prev = lastMoveAt.current;
      for (const t of stamps) {
        if (prev > 0) {
          const dt = t - prev;
          if (dt > 0.05 && dt < 100) intervals.current.push(dt);
        }
        prev = t;
      }
      lastMoveAt.current = prev;
      if (intervals.current.length > 400) {
        intervals.current.splice(0, intervals.current.length - 400);
      }
      if (intervals.current.length > 12) {
        setRateHz(1000 / median(intervals.current));
        setRateSamples(intervals.current.length);
      }

      setPosition({ x: e.clientX, y: e.clientY });
      setMovement({ x: e.movementX, y: e.movementY });
      setDistance((d) => d + Math.hypot(e.movementX, e.movementY));

      const canvas = padRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        if (inside) {
          trail.current.push({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          if (trail.current.length > 300) trail.current.shift();
          drawTrail();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      setWheel((prev) => ({
        x: e.deltaX,
        y: e.deltaY,
        z: e.deltaZ,
        mode: e.deltaMode,
        ticks: prev.ticks + 1,
        totalY: prev.totalY + e.deltaY,
      }));
    };

    const onContextMenu = (e: MouseEvent) => {
      if (blockContextMenu) e.preventDefault();
    };

    const onLockChange = () => setLocked(document.pointerLockElement !== null);

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("pointerlockchange", onLockChange);
    // Auxclick is what fires for the back and forward side buttons in some
    // browsers; pointerup already covers them, so this only guards the default.
    const onAux = (e: MouseEvent) => {
      if (e.button === 3 || e.button === 4) e.preventDefault();
    };
    window.addEventListener("auxclick", onAux);

    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("auxclick", onAux);
      document.removeEventListener("pointerlockchange", onLockChange);
    };
  }, [blockContextMenu, drawTrail]);

  const totalBounces = useMemo(() => stats.reduce((n, s) => n + s.bounces, 0), [stats]);
  const totalClicks = useMemo(() => stats.reduce((n, s) => n + s.clicks, 0), [stats]);

  const reset = () => {
    setDown(new Set());
    setSeen(new Set());
    setStats(BUTTON_NAMES.map(emptyButtonStats));
    setDistance(0);
    setWheel({ x: 0, y: 0, z: 0, mode: 0, ticks: 0, totalY: 0 });
    intervals.current = [];
    lastMoveAt.current = 0;
    setRateHz(null);
    setRateSamples(0);
    trail.current = [];
    drawTrail();
  };

  return (
    <div className="space-y-4">
      <Notice tone={blockContextMenu ? "accent" : "default"}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Toggle
            checked={blockContextMenu}
            onChange={setBlockContextMenu}
            label="Block right-click menu"
            hint="Otherwise the context menu opens before the test sees the button"
          />
          <span className="text-xs text-faint">
            Side buttons may still navigate back or forward, depending on the browser.
          </span>
        </div>
      </Notice>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <Panel
          title="Buttons"
          subtitle={`${seen.size} of 5 seen`}
          action={
            <Button size="sm" variant="ghost" onClick={reset}>
              Reset
            </Button>
          }
        >
          <div className="flex flex-col items-center gap-4">
            <MouseDiagram down={down} seen={seen} />
            <ul className="w-full space-y-1">
              {BUTTON_NAMES.map((name, i) => (
                <li
                  key={name}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    down.has(i)
                      ? "bg-accent/18 text-accent"
                      : seen.has(i)
                        ? "bg-surface-2 text-muted"
                        : "text-faint"
                  }`}
                >
                  <span className="font-medium">
                    {name} <span className="text-faint">· button {i}</span>
                  </span>
                  <span className="readout">
                    {stats[i].clicks} {stats[i].bounces > 0 && <span className="text-bad">· {stats[i].bounces} bounce</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Movement" subtitle="Move across the pad to draw a trail">
            <canvas
              ref={padRef}
              className="block h-48 w-full cursor-crosshair rounded-lg bg-surface-2 sm:h-56"
            />
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <Stat label="Position" value={`${position.x}, ${position.y}`} />
              <Stat label="Movement" value={`${movement.x}, ${movement.y}`} />
              <Stat label="Distance" value={`${Math.round(distance)} px`} />
              <Stat
                label="Report rate"
                value={rateHz ? `${Math.round(rateHz)} Hz` : "move to measure"}
                tone="accent"
                title={rateSamples ? `${rateSamples} samples` : undefined}
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-faint">
              Report rate is measured from coalesced pointer samples, so it can read the
              full 1000 Hz of a gaming mouse rather than the 60 Hz the page redraws at.
              Keep moving steadily for a second to let it settle.
            </p>
          </Panel>

          <div className="grid gap-4 sm:grid-cols-2">
            <Panel title="Scroll wheel">
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <Stat label="Delta Y" value={wheel.y.toFixed(1)} tone={wheel.y !== 0 ? "accent" : "default"} />
                <Stat label="Delta X" value={wheel.x.toFixed(1)} tone={wheel.x !== 0 ? "accent" : "default"} />
                <Stat label="Notches" value={wheel.ticks} />
                <Stat label="Total Y" value={Math.round(wheel.totalY)} />
              </div>
              <p className="mt-3 text-xs text-faint">
                Delta mode {wheel.mode} ({["pixels", "lines", "pages"][wheel.mode] ?? "unknown"}).
                Tilt the wheel sideways to test horizontal scroll.
              </p>
            </Panel>

            <Panel title="Click health">
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <Stat label="Clicks" value={totalClicks} />
                <Stat
                  label="Suspect events"
                  value={totalBounces}
                  tone={totalBounces > 0 ? "bad" : "good"}
                />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-faint">
                {totalBounces > 0
                  ? "A press shorter than 15 ms, or two presses inside 60 ms, is switch chatter — the fault behind a mouse that double-clicks on its own."
                  : "No chatter seen. Click each button quickly a few dozen times to give a failing switch a chance to show itself."}
              </p>
              <Button
                size="sm"
                className="mt-3"
                onClick={() => {
                  if (locked) document.exitPointerLock();
                  else void padRef.current?.requestPointerLock();
                }}
              >
                {locked ? "Release pointer" : "Lock pointer for raw movement"}
              </Button>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}

function MouseDiagram({ down, seen }: { down: Set<number>; seen: Set<number> }) {
  const fill = (i: number) =>
    down.has(i) ? "var(--color-accent)" : seen.has(i) ? "var(--color-good)" : "var(--color-surface-3)";
  const opacity = (i: number) => (down.has(i) ? 1 : seen.has(i) ? 0.25 : 1);
  const edge = "var(--color-border-strong)";

  return (
    <svg viewBox="0 0 140 224" className="h-52 w-auto" role="img" aria-label="Mouse buttons">
      <path
        d="M70 8C100 8 126 34 126 70V158C126 194 100 214 70 214C40 214 14 194 14 158V70C14 34 40 8 70 8Z"
        fill="var(--color-surface)"
        stroke={edge}
        strokeWidth="2"
      />
      <path
        d="M67 10C42 11 17 34 16 68V96H67Z"
        fill={fill(0)}
        fillOpacity={opacity(0)}
        stroke={edge}
        strokeWidth="1.5"
      />
      <path
        d="M73 10C98 11 123 34 124 68V96H73Z"
        fill={fill(2)}
        fillOpacity={opacity(2)}
        stroke={edge}
        strokeWidth="1.5"
      />
      <rect x={62} y={28} width={16} height={36} rx={8} fill={fill(1)} fillOpacity={opacity(1)} stroke={edge} strokeWidth="1.5" />
      <rect x={4} y={74} width={12} height={24} rx={5} fill={fill(3)} fillOpacity={opacity(3)} stroke={edge} strokeWidth="1.5" />
      <rect x={4} y={102} width={12} height={24} rx={5} fill={fill(4)} fillOpacity={opacity(4)} stroke={edge} strokeWidth="1.5" />
      <text x={70} y={140} textAnchor="middle" fontSize="10" fill="var(--color-faint)">
        wheel
      </text>
      <text x={70} y={156} textAnchor="middle" fontSize="10" fill="var(--color-faint)">
        + side buttons
      </text>
    </svg>
  );
}
