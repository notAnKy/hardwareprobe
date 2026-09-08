"use client";

import { useSyncExternalStore } from "react";

/**
 * Canvas cannot use CSS variables, so anything drawn has to resolve the tokens
 * to real colours first. Reading them back from the document keeps globals.css
 * the single source of truth instead of duplicating hexes across canvases.
 */
export const THEME_KEYS = [
  "bg",
  "surface",
  "surface-2",
  "surface-3",
  "border",
  "border-strong",
  "text",
  "muted",
  "faint",
  "accent",
  "good",
  "warn",
  "bad",
  "info",
] as const;

export type ThemeKey = (typeof THEME_KEYS)[number];
export type ThemeColors = Record<ThemeKey, string>;

/** Values matching globals.css, used before the document can be measured. */
const FALLBACK: ThemeColors = {
  bg: "#0a0a0a",
  surface: "#0e0e0e",
  "surface-2": "#141414",
  "surface-3": "#1c1c1c",
  border: "#242424",
  "border-strong": "#383838",
  text: "#e6e3dd",
  muted: "#a5a099",
  faint: "#858077",
  accent: "#ffb000",
  good: "#46d17f",
  warn: "#ff9d3d",
  bad: "#ff5f56",
  info: "#6fb7ff",
};

export function readThemeColors(): ThemeColors {
  if (typeof window === "undefined") return FALLBACK;
  const style = getComputedStyle(document.documentElement);
  const out = { ...FALLBACK };
  for (const key of THEME_KEYS) {
    const value = style.getPropertyValue(`--color-${key}`).trim();
    if (value) out[key] = value;
  }
  return out;
}

/**
 * The tokens never change while the page is open, so the store never notifies
 * and the snapshot is read once and cached. Caching matters: useSyncExternalStore
 * compares snapshots by identity and would loop on a fresh object each call.
 */
let cachedColors: ThemeColors | null = null;
const subscribeToNothing = () => () => {};
const getColorSnapshot = (): ThemeColors => (cachedColors ??= readThemeColors());
const getServerColorSnapshot = (): ThemeColors => FALLBACK;

export function useThemeColors(): ThemeColors {
  return useSyncExternalStore(subscribeToNothing, getColorSnapshot, getServerColorSnapshot);
}

/** `#rrggbb` plus an alpha, as an rgba() string canvas will accept. */
export function withAlpha(color: string, alpha: number): string {
  const hex = color.trim();
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
