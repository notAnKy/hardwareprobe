"use client";

import { useEffect, useRef, type RefObject } from "react";

export type DrawFn = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dtMs: number,
) => void;

/**
 * Keeps a canvas backing store matched to its laid-out size and the device
 * pixel ratio, then calls `draw` every frame with a context already scaled so
 * all drawing happens in CSS pixels.
 */
export function useDprCanvas(
  ref: RefObject<HTMLCanvasElement | null>,
  draw: DrawFn,
  active = true,
) {
  const drawRef = useRef(draw);

  // Written after commit rather than during render; the frame callback runs
  // after paint, so it always sees the function from the latest render.
  useEffect(() => {
    drawRef.current = draw;
  });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !active) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const bw = Math.round(width * dpr);
      const bh = Math.round(height * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = now - last;
      last = now;
      if (width > 0 && height > 0) drawRef.current(ctx, width, height, dt);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [ref, active]);
}
