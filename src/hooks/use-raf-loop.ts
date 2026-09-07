"use client";

import { useEffect, useRef } from "react";

/**
 * Runs `callback` once per animation frame while `active`.
 * The callback lives in a ref so changing it never restarts the loop.
 */
export function useRafLoop(callback: (dtMs: number, nowMs: number) => void, active = true) {
  const cbRef = useRef(callback);

  // Written after commit rather than during render; frame callbacks fire after
  // paint, so the loop never sees a stale function.
  useEffect(() => {
    cbRef.current = callback;
  });

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      cbRef.current(now - last, now);
      last = now;
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}
