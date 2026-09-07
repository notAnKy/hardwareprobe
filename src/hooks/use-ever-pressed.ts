"use client";

import { useCallback, useState } from "react";
import type { PadButton } from "./use-gamepads";

type Tracked = { key: string; seen: boolean[] };

/** A button counts as pressed if it latched or crossed half travel. */
const isDown = (b: PadButton) => b.pressed || b.value > 0.5;

/**
 * Folds the current button state into the accumulated one, returning the same
 * object when nothing changed so the caller can skip the state update.
 */
function fold(state: Tracked, key: string, buttons: readonly PadButton[]): Tracked {
  if (state.key !== key) {
    return { key, seen: buttons.map(isDown) };
  }

  let changed = state.seen.length !== buttons.length;
  const seen = changed
    ? Array.from({ length: buttons.length }, (_, i) => state.seen[i] ?? false)
    : state.seen.slice();

  for (let i = 0; i < buttons.length; i++) {
    if (!seen[i] && isDown(buttons[i])) {
      seen[i] = true;
      changed = true;
    }
  }

  return changed ? { key, seen } : state;
}

/**
 * Remembers which buttons have been pressed at least once, so a user can walk
 * the whole pad and see what never registered. Resets when `key` changes, which
 * is how switching slots or reconnecting a pad starts a fresh check.
 *
 * The fold happens during render rather than in an effect: the pad is polled
 * every frame, and an effect would add a second render on top of every one of
 * those. Updating state during render is React's own idiom for state derived
 * from changing input, and it converges because an unchanged fold returns the
 * identical object.
 */
export function useEverPressed(key: string, buttons: readonly PadButton[]) {
  const [state, setState] = useState<Tracked>(() => ({ key, seen: [] }));

  const next = fold(state, key, buttons);
  if (next !== state) setState(next);

  const reset = useCallback(() => setState((prev) => ({ key: prev.key, seen: [] })), []);

  return {
    seen: next.seen,
    reset,
    count: next.seen.reduce((n, v) => n + (v ? 1 : 0), 0),
  };
}
