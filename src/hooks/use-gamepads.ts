"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { parsePadId, type ParsedPadId } from "@/lib/gamepad-db";
import { useRafLoop } from "./use-raf-loop";

export type PadButton = {
  pressed: boolean;
  touched: boolean;
  value: number;
};

export type PadSnapshot = {
  index: number;
  id: string;
  mapping: string;
  connected: boolean;
  /** Browser timestamp of the last state change, in ms. */
  timestamp: number;
  axes: number[];
  buttons: PadButton[];
  hasVibration: boolean;
  info: ParsedPadId;
};

/** Slots always rendered, matching the four the Gamepad API guarantees. */
export const MIN_SLOTS = 4;

function readPads(): (Gamepad | null)[] {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return [];
  try {
    return Array.from(navigator.getGamepads());
  } catch {
    return [];
  }
}

function snapshot(pad: Gamepad): PadSnapshot {
  const actuator = (pad as Gamepad & { vibrationActuator?: unknown }).vibrationActuator;
  return {
    index: pad.index,
    id: pad.id,
    mapping: pad.mapping || "none",
    connected: pad.connected,
    timestamp: pad.timestamp,
    axes: Array.from(pad.axes),
    buttons: Array.from(pad.buttons, (b) => ({
      pressed: b.pressed,
      touched: b.touched,
      value: b.value,
    })),
    hasVibration: Boolean(actuator),
    info: parsePadId(pad.id, pad.mapping),
  };
}

function sameSnapshot(a: PadSnapshot | null, b: PadSnapshot | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.id !== b.id || a.connected !== b.connected) return false;
  if (a.axes.length !== b.axes.length || a.buttons.length !== b.buttons.length) return false;
  for (let i = 0; i < a.axes.length; i++) if (a.axes[i] !== b.axes[i]) return false;
  for (let i = 0; i < a.buttons.length; i++) {
    const x = a.buttons[i];
    const y = b.buttons[i];
    if (x.pressed !== y.pressed || x.touched !== y.touched || x.value !== y.value) return false;
  }
  return true;
}

const subscribeToNothing = () => () => {};
const hasGamepadApi = () =>
  typeof navigator !== "undefined" && typeof navigator.getGamepads === "function";

export type GamepadsState = {
  /** One entry per slot, null where nothing is connected. At least MIN_SLOTS long. */
  pads: (PadSnapshot | null)[];
  connectedCount: number;
  /** False when the browser has no Gamepad API at all. */
  supported: boolean;
  /** Live Gamepad object for the given slot, for vibration and other live calls. */
  getLivePad: (index: number) => Gamepad | null;
};

/**
 * Polls the Gamepad API every animation frame. Polling is mandatory: Chromium
 * hands out immutable snapshots, so a stored Gamepad object never updates, and
 * the connection events alone never report stick or button movement.
 */
export function useGamepads(active = true): GamepadsState {
  // Read through a store rather than an effect so the server renders the
  // supported case and the client corrects it during hydration if it is wrong.
  const supported = useSyncExternalStore(subscribeToNothing, hasGamepadApi, () => true);
  const [pads, setPads] = useState<(PadSnapshot | null)[]>(() =>
    Array.from({ length: MIN_SLOTS }, () => null),
  );
  const padsRef = useRef(pads);

  useRafLoop(() => {
    const raw = readPads();
    const slots = Math.max(MIN_SLOTS, raw.length);
    const next: (PadSnapshot | null)[] = new Array(slots);

    let changed = padsRef.current.length !== slots;
    for (let i = 0; i < slots; i++) {
      const pad = raw[i];
      next[i] = pad && pad.connected ? snapshot(pad) : null;
      if (!changed && !sameSnapshot(next[i], padsRef.current[i] ?? null)) changed = true;
    }

    if (changed) {
      padsRef.current = next;
      setPads(next);
    }
  }, active && supported);

  // Chromium hides gamepads until the page has seen input, so these events are
  // what wake the list up on first connect even before the poll sees anything.
  useEffect(() => {
    const bump = () => {
      const raw = readPads();
      const slots = Math.max(MIN_SLOTS, raw.length);
      const next = Array.from({ length: slots }, (_, i) => {
        const pad = raw[i];
        return pad && pad.connected ? snapshot(pad) : null;
      });
      padsRef.current = next;
      setPads(next);
    };
    window.addEventListener("gamepadconnected", bump);
    window.addEventListener("gamepaddisconnected", bump);
    return () => {
      window.removeEventListener("gamepadconnected", bump);
      window.removeEventListener("gamepaddisconnected", bump);
    };
  }, []);

  const getLivePad = useCallback((index: number) => readPads()[index] ?? null, []);

  return {
    pads,
    connectedCount: pads.reduce((n, p) => n + (p ? 1 : 0), 0),
    supported,
    getLivePad,
  };
}
