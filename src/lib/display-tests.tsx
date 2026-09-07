import type { CSSProperties, ReactNode } from "react";

export type Pattern = {
  id: string;
  label: string;
  /** Fills the whole screen. Nothing else is drawn over it but the hint bar. */
  render: ReactNode;
  /** Tone for the hint bar, so a white field does not get white text. */
  onLight?: boolean;
};

export type DisplayTest = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** What to actually look for once the pattern is up. */
  guidance: string;
  patterns: Pattern[];
};

const fill = (background: string): CSSProperties => ({ position: "absolute", inset: 0, background });

function Solid({ color }: { color: string }) {
  return <div style={fill(color)} />;
}

const SOLIDS: Array<[string, string, boolean]> = [
  ["Black", "#000000", false],
  ["White", "#ffffff", true],
  ["Red", "#ff0000", false],
  ["Green", "#00ff00", true],
  ["Blue", "#0000ff", false],
  ["Cyan", "#00ffff", true],
  ["Magenta", "#ff00ff", false],
  ["Yellow", "#ffff00", true],
  ["50% grey", "#808080", false],
];

/** Steps just above black and just below white, to find crushed detail. */
function ClippingSteps({ mode }: { mode: "black" | "white" }) {
  const values =
    mode === "black" ? [0, 1, 2, 3, 4, 6, 8, 10, 12, 16] : [255, 254, 253, 252, 251, 249, 247, 245, 243, 239];
  return (
    <div
      style={{
        ...fill(mode === "black" ? "#000" : "#fff"),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "1.5vw",
        flexWrap: "wrap",
        padding: "4vw",
      }}
    >
      {values.map((v) => (
        <div key={v} style={{ textAlign: "center" }}>
          <div
            style={{
              width: "7vw",
              height: "7vw",
              minWidth: 48,
              minHeight: 48,
              background: `rgb(${v},${v},${v})`,
              outline: `1px solid rgb(${mode === "black" ? 40 : 215},${mode === "black" ? 40 : 215},${mode === "black" ? 40 : 215})`,
            }}
          />
          <div
            style={{
              marginTop: 6,
              fontSize: 11,
              fontFamily: "ui-monospace, monospace",
              color: mode === "black" ? "#666" : "#999",
            }}
          >
            {v}
          </div>
        </div>
      ))}
    </div>
  );
}

function MotionBars({ seconds }: { seconds: number }) {
  // A CSS animation rather than a rAF loop: it runs on the compositor, so the
  // motion stays smooth even while the main thread is busy, which is the whole
  // point of a ghosting test.
  return (
    <div style={fill("#808080")}>
      {[22, 50, 78].map((top) => (
        <div
          key={top}
          style={{
            position: "absolute",
            top: `${top}%`,
            left: 0,
            width: "12vw",
            height: "12vh",
            marginTop: "-6vh",
            background: top === 50 ? "#ffffff" : "#000000",
            borderRadius: 8,
            animation: `ht-slide ${seconds}s linear infinite`,
          }}
        />
      ))}
    </div>
  );
}

export const DISPLAY_TESTS: DisplayTest[] = [
  {
    id: "solid",
    name: "Dead pixel & uniformity",
    tagline: "Nine full-screen colours",
    description:
      "Flood the panel with one colour at a time. A pixel that stays black on every colour is dead; one stuck bright on a black field is a stuck subpixel.",
    guidance:
      "Look closely at each field, including the corners. Dead pixels show as black dots on the bright fields; stuck ones as coloured dots on black. Blotchy brightness on the grey field is panel non-uniformity.",
    patterns: SOLIDS.map(([label, color, onLight]) => ({
      id: label,
      label,
      onLight,
      render: <Solid color={color} />,
    })),
  },
  {
    id: "bleed",
    name: "Backlight bleed & glow",
    tagline: "Pure black, lights off",
    description:
      "A black screen in a dark room. Light leaking in from the edges is backlight bleed; a haze in the corners that shifts as you move your head is IPS glow, which is normal.",
    guidance:
      "Turn the room lights off and set the monitor to its usual brightness. Bleed stays put when you move your head; glow changes with the viewing angle.",
    patterns: [{ id: "black", label: "Pure black", render: <Solid color="#000000" /> }],
  },
  {
    id: "gradient",
    name: "Gradient & banding",
    tagline: "Smooth ramps per channel",
    description:
      "A smooth ramp should look continuous. Visible steps mean banding, usually from a 6-bit panel, an aggressive colour profile, or a limited-range signal.",
    guidance:
      "Step back a little and look for vertical stripes rather than a smooth fade. Some dithering noise is fine; hard bands are not.",
    patterns: [
      { id: "grey", label: "Greyscale", render: <div style={fill("linear-gradient(to right, #000, #fff)")} /> },
      { id: "red", label: "Red", render: <div style={fill("linear-gradient(to right, #000, #f00)")} /> },
      { id: "green", label: "Green", render: <div style={fill("linear-gradient(to right, #000, #0f0)")} /> },
      { id: "blue", label: "Blue", render: <div style={fill("linear-gradient(to right, #000, #00f)")} /> },
      {
        id: "vertical",
        label: "Vertical greyscale",
        render: <div style={fill("linear-gradient(to bottom, #000, #fff)")} />,
      },
    ],
  },
  {
    id: "clipping",
    name: "Black & white level",
    tagline: "Near-black and near-white steps",
    description:
      "Ten patches either just above black or just below white. If the darkest few blend together, shadow detail is being crushed; the same at the top end is blown highlights.",
    guidance:
      "You should be able to tell every patch from its neighbour. If patches 0 to 4 look identical, lower the contrast or check for a limited-range (16-235) signal.",
    patterns: [
      { id: "black-level", label: "Black level", render: <ClippingSteps mode="black" /> },
      { id: "white-level", label: "White level", onLight: true, render: <ClippingSteps mode="white" /> },
    ],
  },
  {
    id: "motion",
    name: "Ghosting & motion",
    tagline: "Moving bars at three speeds",
    description:
      "Bars sweeping across a grey field. Trails behind them are ghosting; a bright edge in front is overdrive overshoot, which means the response setting is too aggressive.",
    guidance:
      "Track a bar with your eyes as it moves. A clean bar has sharp edges; a smeared trailing edge is ghosting, and a pale halo on the leading edge is inverse ghosting.",
    patterns: [
      { id: "slow", label: "Slow", render: <MotionBars seconds={4} /> },
      { id: "medium", label: "Medium", render: <MotionBars seconds={2} /> },
      { id: "fast", label: "Fast", render: <MotionBars seconds={1} /> },
    ],
  },
  {
    id: "sharpness",
    name: "Sharpness & scaling",
    tagline: "One-pixel patterns",
    description:
      "Patterns built from single-pixel lines. On a display running at its native resolution these stay crisp; if they shimmer or look soft, the image is being scaled.",
    guidance:
      "The checkerboard should read as an even grey from a distance and as crisp dots up close. Blurring, moiré or uneven line weight means you are not at native resolution, or sharpening is turned up.",
    patterns: [
      {
        id: "checker",
        label: "1px checkerboard",
        render: (
          <div
            style={{
              ...fill("#000"),
              backgroundImage:
                "repeating-conic-gradient(#000 0% 25%, #fff 0% 50%)",
              backgroundSize: "2px 2px",
            }}
          />
        ),
      },
      {
        id: "vlines",
        label: "1px vertical lines",
        render: (
          <div
            style={{
              ...fill("#000"),
              backgroundImage: "repeating-linear-gradient(to right, #000 0 1px, #fff 1px 2px)",
            }}
          />
        ),
      },
      {
        id: "hlines",
        label: "1px horizontal lines",
        render: (
          <div
            style={{
              ...fill("#000"),
              backgroundImage: "repeating-linear-gradient(to bottom, #000 0 1px, #fff 1px 2px)",
            }}
          />
        ),
      },
      {
        id: "grid",
        label: "Geometry grid",
        render: (
          <div
            style={{
              ...fill("#000"),
              backgroundImage:
                "repeating-linear-gradient(to right, #3a3a3a 0 1px, transparent 1px 64px), repeating-linear-gradient(to bottom, #3a3a3a 0 1px, transparent 1px 64px)",
            }}
          />
        ),
      },
    ],
  },
];

export const testById = (id: string) => DISPLAY_TESTS.find((t) => t.id === id);
