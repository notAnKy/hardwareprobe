"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Notice, Panel, Stat } from "@/components/ui";
import { DISPLAY_TESTS, type DisplayTest } from "@/lib/display-tests";

/** How long the hint bar stays up before fading out of the way. */
const HINT_MS = 3500;

type Active = { test: DisplayTest; index: number };

export function DisplayTester() {
  const [active, setActive] = useState<Active | null>(null);
  const [hintVisible, setHintVisible] = useState(true);
  const [fullscreenFailed, setFullscreenFailed] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const hintTimer = useRef<number | null>(null);

  const showHint = useCallback(() => {
    setHintVisible(true);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHintVisible(false), HINT_MS);
  }, []);

  const exit = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    setActive(null);
    setFullscreenFailed(false);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
  }, []);

  const open = (test: DisplayTest, index = 0) => {
    setActive({ test, index });
    setFullscreenFailed(false);
    showHint();
  };

  const step = useCallback((delta: number) => {
    setActive((current) => {
      if (!current) return current;
      const count = current.test.patterns.length;
      return { ...current, index: (current.index + delta + count) % count };
    });
    showHint();
  }, [showHint]);

  // Fullscreen has to be requested from the element once it exists, so it waits
  // for the overlay to mount rather than firing inside the click handler.
  useEffect(() => {
    if (!active || document.fullscreenElement) return;
    const node = overlayRef.current;
    if (!node) return;
    void node.requestFullscreen().catch(() => setFullscreenFailed(true));
  }, [active]);

  // Leaving fullscreen by any route - Escape, F11, the window manager - should
  // close the overlay too, or the page is left covered with no way out.
  useEffect(() => {
    if (!active) return;
    const onChange = () => {
      if (!document.fullscreenElement && !fullscreenFailed) setActive(null);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [active, fullscreenFailed]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        exit();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        step(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, exit, step]);

  useEffect(
    () => () => {
      if (hintTimer.current) window.clearTimeout(hintTimer.current);
    },
    [],
  );

  const pattern = active?.test.patterns[active.index];

  return (
    <div className="space-y-4">
      <Notice tone="accent" title="Before you start">
        Set the display to the brightness you actually use, and run at its native
        resolution. For the bleed test, turn the room lights off and give your eyes a
        minute to adjust — most reported &ldquo;bleed&rdquo; is just a bright room.
      </Notice>

      <div className="grid border-l border-t border-border sm:grid-cols-2 xl:grid-cols-3">
        {DISPLAY_TESTS.map((test) => (
          <button
            key={test.id}
            type="button"
            onClick={() => open(test)}
            className="group flex flex-col border-b border-r border-border p-5 text-left transition hover:bg-surface"
          >
            <h2 className="text-[12px] font-medium uppercase tracking-[0.12em] transition group-hover:text-accent">{test.name}</h2>
            <p className="mt-1 text-[11px] text-faint">{test.tagline}</p>
            <p className="mt-3 flex-1 text-[13px] leading-relaxed text-muted">
              {test.description}
            </p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-[11px] text-faint">
                {test.patterns.length} {test.patterns.length === 1 ? "pattern" : "patterns"}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-faint transition group-hover:text-text">
                Run fullscreen
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </span>
            </div>
          </button>
        ))}
      </div>

      <Panel title="What to look for" subtitle="A short read before each test">
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {DISPLAY_TESTS.map((test) => (
            <div key={test.id}>
              <dt className="text-[11px] font-medium uppercase tracking-[0.12em]">{test.name}</dt>
              <dd className="mt-1 text-xs leading-relaxed text-muted">{test.guidance}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel title="This screen">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <ScreenStats />
        </div>
      </Panel>

      {active && pattern && (
        <div
          ref={overlayRef}
          className="fixed inset-0 z-100 cursor-none overflow-hidden bg-black"
          onMouseMove={showHint}
          onClick={() => step(1)}
        >
          {pattern.render}

          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 p-4 text-center text-[13px] transition-opacity duration-500 ${
              hintVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <span
              className="rounded-lg px-3 py-1.5 font-medium backdrop-blur-sm"
              style={{
                background: pattern.onLight ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0.6)",
                color: "#fff",
              }}
            >
              {active.test.name} — {pattern.label} ({active.index + 1}/{active.test.patterns.length})
              <span className="ml-3 font-normal opacity-70">
                click or → next · ← back · Esc exit
              </span>
            </span>
          </div>

          {fullscreenFailed && (
            <div className="pointer-events-none absolute inset-x-0 top-0 p-4 text-center">
              <span className="rounded-lg bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur-sm">
                Fullscreen was refused, so the browser chrome is still showing. Press F11
                for a true fullscreen result.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ScreenStats() {
  const [info, setInfo] = useState<{
    resolution: string;
    viewport: string;
    dpr: number;
    depth: number;
    native: boolean;
  } | null>(null);

  useEffect(() => {
    const read = () =>
      setInfo({
        resolution: screen.width > 0 ? `${screen.width} x ${screen.height}` : "unknown",
        viewport: `${window.innerWidth} x ${window.innerHeight}`,
        dpr: window.devicePixelRatio,
        depth: screen.colorDepth,
        // A fractional ratio means the desktop is scaled, which softens the
        // one-pixel patterns no matter how good the panel is.
        native: Number.isInteger(window.devicePixelRatio),
      });
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);

  if (!info) return <p className="text-[13px] text-faint">Reading…</p>;

  return (
    <>
      <Stat label="Screen" value={info.resolution} />
      <Stat label="Browser viewport" value={info.viewport} />
      <Stat label="Pixel ratio" value={`${info.dpr}x`} tone={info.native ? "good" : "warn"} />
      <Stat label="Colour depth" value={`${info.depth}-bit`} />
      <Stat
        label="Scaling"
        value={info.native ? "1:1 pixels" : "Fractional"}
        tone={info.native ? "good" : "warn"}
        title={
          info.native
            ? "One CSS pixel maps to a whole number of device pixels."
            : "The desktop is scaled by a fraction, so single-pixel patterns will look soft."
        }
      />
    </>
  );
}
