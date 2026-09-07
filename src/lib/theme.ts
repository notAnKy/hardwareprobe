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
  "violet",
] as const;

export type ThemeKey = (typeof THEME_KEYS)[number];
export type ThemeColors = Record<ThemeKey, string>;

/** Values matching globals.css, used before the document can be measured. */
const FALLBACK: ThemeColors = {
  bg: "#0a0c10",
  surface: "#11141a",
  "surface-2": "#171b23",
  "surface-3": "#1e232d",
  border: "#262c37",
  "border-strong": "#333b49",
  text: "#e7eaf0",
  muted: "#8e97a8",
  faint: "#5d6675",
  accent: "#4f8cff",
  good: "#3ddc97",
  warn: "#f5b342",
  bad: "#ff6b6b",
  violet: "#a78bfa",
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
