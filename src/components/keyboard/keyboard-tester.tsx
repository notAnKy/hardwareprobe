"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Meter, Notice, Panel, Stat, Toggle } from "@/components/ui";
import {
  BOARD_CODES,
  BOARD_HEIGHT,
  BOARD_WIDTH,
  describeCode,
  KEYS,
} from "@/lib/keyboard-layout";

type LogEntry = {
  id: number;
  type: "down" | "up";
  code: string;
  key: string;
  keyCode: number;
  location: number;
  repeat: boolean;
  modifiers: string;
  at: number;
};

const MAX_LOG = 60;

/**
 * Combinations the OS or browser swallows before the page ever sees them.
 * preventDefault cannot reach these, so capture mode says so rather than
 * pretending they are testable here.
 */
const RESERVED = ["Alt+Tab", "Ctrl+W", "Ctrl+T", "Ctrl+N", "F12"];

export function KeyboardTester() {
  const [pressed, setPressed] = useState<Set<string>>(new Set());
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [log, setLog] = useState<LogEntry[]>([]);
  const [maxSimultaneous, setMaxSimultaneous] = useState(0);
  const [capture, setCapture] = useState(true);
  const [extraCodes, setExtraCodes] = useState<Set<string>>(new Set());
  const logId = useRef(0);

  const push = useCallback((entry: Omit<LogEntry, "id">) => {
    setLog((prev) => [{ ...entry, id: logId.current++ }, ...prev].slice(0, MAX_LOG));
  }, []);

  useEffect(() => {
    const modifiersOf = (e: KeyboardEvent) =>
      [e.ctrlKey && "Ctrl", e.shiftKey && "Shift", e.altKey && "Alt", e.metaKey && "Meta"]
        .filter(Boolean)
        .join(" + ") || "none";

    const onDown = (e: KeyboardEvent) => {
      // Without this, Tab moves focus and Space scrolls before the test sees them.
      if (capture) e.preventDefault();

      setPressed((prev) => {
        if (prev.has(e.code)) return prev;
        const next = new Set(prev).add(e.code);
        setMaxSimultaneous((m) => Math.max(m, next.size));
        return next;
      });
      setSeen((prev) => (prev.has(e.code) ? prev : new Set(prev).add(e.code)));
      if (e.code && !BOARD_CODES.has(e.code)) {
        setExtraCodes((prev) => (prev.has(e.code) ? prev : new Set(prev).add(e.code)));
      }

      push({
        type: "down",
        code: e.code,
        key: e.key,
        keyCode: e.keyCode,
        location: e.location,
        repeat: e.repeat,
        modifiers: modifiersOf(e),
        at: performance.now(),
      });
    };

    const onUp = (e: KeyboardEvent) => {
      if (capture) e.preventDefault();
      setPressed((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
      push({
        type: "up",
        code: e.code,
        key: e.key,
        keyCode: e.keyCode,
        location: e.location,
        repeat: false,
        modifiers: modifiersOf(e),
        at: performance.now(),
      });
    };

    // A key held while the window loses focus never sends its keyup, which would
    // otherwise look exactly like a stuck switch.
    const onBlur = () => setPressed(new Set());

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [capture, push]);

  const untested = useMemo(() => KEYS.filter((k) => !seen.has(k.code)), [seen]);
  const testedCount = KEYS.length - untested.length;

  const reset = () => {
    setSeen(new Set());
    setPressed(new Set());
    setLog([]);
    setMaxSimultaneous(0);
    setExtraCodes(new Set());
  };

  return (
    <div className="space-y-4">
      <Notice tone={capture ? "accent" : "default"}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Toggle
            checked={capture}
            onChange={setCapture}
            label="Capture keys"
            hint="Stops Tab, Space and the arrows from acting on the page"
          />
          <span className="text-xs text-faint">
            {capture
              ? `Keys are intercepted, refresh included. ${RESERVED.join(", ")} still belong to the system.`
              : "Keys reach the page normally, so Tab will move focus away and Space will scroll."}
          </span>
        </div>
      </Notice>

      <Panel
        title="Board"
        subtitle={`${testedCount} of ${KEYS.length} keys registered`}
        action={
          <Button size="sm" variant="ghost" onClick={reset}>
            Reset
          </Button>
        }
      >
        <div className="overflow-x-auto pb-1">
          <div
            className="relative min-w-[760px]"
            style={{ aspectRatio: `${BOARD_WIDTH} / ${BOARD_HEIGHT}` }}
          >
            {KEYS.map((k) => {
              const isDown = pressed.has(k.code);
              const isSeen = seen.has(k.code);
              return (
                <div
                  key={k.code}
                  className="absolute p-[2px]"
                  style={{
                    left: `${(k.x / BOARD_WIDTH) * 100}%`,
                    top: `${(k.y / BOARD_HEIGHT) * 100}%`,
                    width: `${((k.w ?? 1) / BOARD_WIDTH) * 100}%`,
                    height: `${((k.h ?? 1) / BOARD_HEIGHT) * 100}%`,
                  }}
                >
                  <div
                    className={`flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[5px] border text-center leading-none transition-colors duration-75 ${
                      isDown
                        ? "border-accent bg-accent text-white shadow-[0_0_14px_-2px_var(--color-accent)]"
                        : isSeen
                          ? "border-good/40 bg-good/12 text-good"
                          : "border-border bg-surface-2 text-muted"
                    }`}
                  >
                    {k.sub && <span className="text-[9px] opacity-70">{k.sub}</span>}
                    <span className="px-1 text-[10px] font-medium">{k.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 border-t border-border pt-3">
          <Meter value={testedCount / KEYS.length} tone={untested.length ? "accent" : "good"} />
          <p className="mt-2 text-xs leading-relaxed text-faint">
            {untested.length === 0
              ? "Every key on the board has registered."
              : `${untested.length} not yet pressed: ${untested.slice(0, 24).map((k) => k.label).join(", ")}${untested.length > 24 ? "…" : ""}`}
          </p>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <Panel title="Rollover" subtitle="How many keys the board can report at once">
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <Stat label="Held now" value={pressed.size} tone={pressed.size > 0 ? "accent" : "default"} />
            <Stat label="Most at once" value={maxSimultaneous} tone={maxSimultaneous >= 6 ? "good" : "default"} />
            <Stat label="Keys tested" value={`${testedCount} / ${KEYS.length}`} />
            <Stat label="Extra codes" value={extraCodes.size} />
          </div>

          <div className="mt-4 min-h-16 rounded-lg bg-surface-2 p-3">
            {pressed.size === 0 ? (
              <p className="text-xs text-faint">
                Hold several keys at once. A membrane keyboard usually stops at 2 or 3
                simultaneous letters; a mechanical board with n-key rollover keeps counting.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {[...pressed].map((code) => (
                  <li
                    key={code}
                    className="readout rounded-md bg-accent/15 px-2 py-1 text-[11px] font-medium text-accent"
                  >
                    {code}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {extraCodes.size > 0 && (
            <div className="mt-3">
              <p className="label mb-1.5">Codes not on the drawn board</p>
              <ul className="flex flex-wrap gap-1.5">
                {[...extraCodes].map((code) => (
                  <li key={code} className="readout rounded-md bg-surface-3 px-2 py-1 text-[11px] text-muted">
                    {describeCode(code)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>

        <Panel title="Event log" subtitle="Newest first">
          <div className="max-h-80 overflow-y-auto">
            {log.length === 0 ? (
              <p className="text-xs text-faint">Press a key to start logging.</p>
            ) : (
              <table className="w-full text-left text-[11px]">
                <thead className="sticky top-0 bg-surface text-faint">
                  <tr>
                    <th className="pb-1.5 font-medium">code</th>
                    <th className="pb-1.5 font-medium">key</th>
                    <th className="pb-1.5 text-right font-medium">keyCode</th>
                    <th className="pb-1.5 text-right font-medium">loc</th>
                  </tr>
                </thead>
                <tbody className="readout">
                  {log.map((e) => (
                    <tr
                      key={e.id}
                      className={e.type === "down" ? "text-text" : "text-faint"}
                    >
                      <td className="py-0.5 pr-2">
                        <span className={e.type === "down" ? "text-accent" : ""}>
                          {e.type === "down" ? "▼" : "▲"}
                        </span>{" "}
                        {e.code || "—"}
                        {e.repeat && <span className="ml-1 text-warn">rpt</span>}
                      </td>
                      <td className="py-0.5 pr-2">{e.key === " " ? "space" : e.key}</td>
                      <td className="py-0.5 text-right">{e.keyCode}</td>
                      <td className="py-0.5 text-right">{e.location}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
