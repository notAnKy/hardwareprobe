import type { ReactNode } from "react";

export type Tool = {
  slug: string;
  href: string;
  name: string;
  short: string;
  tagline: string;
  description: string;
  icon: ReactNode;
};

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const TOOLS: Tool[] = [
  {
    slug: "gamepad",
    href: "/gamepad",
    name: "Gamepad Tester",
    short: "Gamepad",
    tagline: "Buttons, sticks, triggers, rumble",
    description:
      "Test any wired or wireless controller — PlayStation, Xbox, Switch or generic HID. Live button and axis readouts, stick drift and circularity analysis, trigger travel and vibration.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden {...stroke}>
        <path d="M6.5 8h11a4 4 0 0 1 3.9 3l1 5.4a2.4 2.4 0 0 1-4.3 1.9L16 15.5H8l-2.1 2.8A2.4 2.4 0 0 1 1.6 16.4l1-5.4A4 4 0 0 1 6.5 8Z" />
        <path d="M6.2 11v2.4M5 12.2h2.4M15.6 11.4h.01M18 13h.01" />
      </svg>
    ),
  },
  {
    slug: "gpu",
    href: "/gpu",
    name: "GPU Tester",
    short: "GPU",
    tagline: "Adapter info, limits, stress test",
    description:
      "Identify the graphics adapter your browser is really using, inspect WebGL and WebGPU capabilities, and push it with a scaling render load while watching frame time.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden {...stroke}>
        <rect x="2.5" y="6" width="19" height="12" rx="2" />
        <circle cx="9" cy="12" r="3.2" />
        <path d="M15 9.5h3.5M15 12h3.5M15 14.5h3.5M6 18v2.5M18 18v2.5" />
      </svg>
    ),
  },
  {
    slug: "display",
    href: "/display",
    name: "Display Tester",
    short: "Display",
    tagline: "Dead pixels, bleed, banding, ghosting",
    description:
      "Flood the screen with test patterns to hunt dead and stuck pixels, backlight bleed, colour banding, crushed blacks, ghosting and scaling problems.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden {...stroke}>
        <rect x="2" y="3.5" width="20" height="14" rx="2" />
        <path d="M8.5 21h7M12 17.5V21" />
      </svg>
    ),
  },
  {
    slug: "mic",
    href: "/mic",
    name: "Mic Tester",
    short: "Mic",
    tagline: "Level, waveform, spectrum, playback",
    description:
      "Check that your microphone is picking up sound, see the live waveform and frequency spectrum, measure input level in dB, and record a clip to hear yourself back.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden {...stroke}>
        <rect x="9" y="2.5" width="6" height="11.5" rx="3" />
        <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" />
      </svg>
    ),
  },
  {
    slug: "speakers",
    href: "/speakers",
    name: "Speaker Tester",
    short: "Speakers",
    tagline: "Channels, sweep, tones, output meter",
    description:
      "Check speakers or headphones: prove each channel plays on the right side, sweep 20 Hz to 20 kHz to find buzzing or a dead range, and watch a live meter that shows sound is leaving the page.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden {...stroke}>
        <path d="M11 4.5 6 8.5H3v7h3l5 4z" />
        <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.2a8 8 0 0 1 0 11.6" />
      </svg>
    ),
  },
  {
    slug: "keyboard",
    href: "/keyboard",
    name: "Keyboard Tester",
    short: "Keyboard",
    tagline: "Key codes, rollover, stuck keys",
    description:
      "Press every key and watch it light up. Find dead or stuck switches, measure n-key rollover, inspect raw key codes and repeat behaviour.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden {...stroke}>
        <rect x="1.5" y="5.5" width="21" height="13" rx="2" />
        <path d="M5.5 9h.01M9 9h.01M12.5 9h.01M16 9h.01M18.5 9h.01M5.5 12h.01M9 12h.01M12.5 12h.01M16 12h.01M18.5 12h.01M8 15h8" />
      </svg>
    ),
  },
  {
    slug: "mouse",
    href: "/mouse",
    name: "Mouse Tester",
    short: "Mouse",
    tagline: "Buttons, wheel, polling rate, clicks",
    description:
      "Test every mouse button and the scroll wheel, measure real polling rate and click latency, hunt for double-click faults and sensor jitter.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden {...stroke}>
        <rect x="6" y="2.5" width="12" height="19" rx="6" />
        <path d="M12 6.5v4" />
      </svg>
    ),
  },
];

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);
