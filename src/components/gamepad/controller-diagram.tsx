"use client";

import type { PadButton } from "@/hooks/use-gamepads";
import type { PadBrand } from "@/lib/gamepad-db";

/** Face-button glyphs, in standard-mapping order 0,1,2,3. */
const FACE_GLYPHS: Record<PadBrand, [string, string, string, string]> = {
  playstation: ["✕", "○", "□", "△"],
  xbox: ["A", "B", "X", "Y"],
  nintendo: ["B", "A", "Y", "X"],
  generic: ["A", "B", "X", "Y"],
};

const SHOULDER_GLYPHS: Record<PadBrand, [string, string, string, string]> = {
  playstation: ["L1", "R1", "L2", "R2"],
  xbox: ["LB", "RB", "LT", "RT"],
  nintendo: ["L", "R", "ZL", "ZR"],
  generic: ["L1", "R1", "L2", "R2"],
};

const OFF = "var(--color-surface-3)";
const ON = "var(--color-accent)";
const EDGE = "var(--color-border-strong)";
const WELL = "var(--color-surface-2)";

/** How far a stick knob travels on screen at full deflection. */
const STICK_TRAVEL = 13;
const STICK_WELL_R = 32;
const STICK_CAP_R = 21;
const FACE_R = 15;
const FACE_SPREAD = 30;
const DPAD_HALF = 12;
const DPAD_ARM = 17;

/**
 * The body outline. Grips fall away from a raised shoulder line so the bumpers
 * sit on something, which is what makes the shape read as a controller rather
 * than a rounded blob.
 */
const BODY =
  "M86 78C120 58 170 50 220 50C270 50 320 58 354 78C388 96 406 132 404 170C400 228 378 282 346 288C320 292 304 274 292 248C276 236 254 228 220 228C186 228 164 236 148 248C136 274 120 292 94 288C62 282 40 228 36 170C34 132 52 96 86 78Z";

type Point = { cx: number; cy: number };

type Layout = {
  dpad: Point;
  face: Point;
  sticks: [Point, Point];
  select: Point;
  start: Point;
  guide: Point;
  /** PlayStation pads report a touchpad click as button 17. */
  touchpad?: { x: number; y: number; w: number; h: number };
};

/**
 * PlayStation pads put both sticks side by side below a touchpad; Xbox, Switch
 * and most third-party pads offset the left stick up and the D-pad down. Drawing
 * the right one is most of what makes the diagram look like the pad in hand.
 */
function layoutFor(brand: PadBrand): Layout {
  if (brand === "playstation") {
    return {
      dpad: { cx: 116, cy: 116 },
      face: { cx: 324, cy: 116 },
      sticks: [
        { cx: 168, cy: 182 },
        { cx: 272, cy: 182 },
      ],
      select: { cx: 160, cy: 70 },
      start: { cx: 280, cy: 70 },
      guide: { cx: 220, cy: 150 },
      touchpad: { x: 168, y: 74, w: 104, h: 52 },
    };
  }
  return {
    dpad: { cx: 185, cy: 195 },
    face: { cx: 306, cy: 116 },
    sticks: [
      { cx: 140, cy: 120 },
      { cx: 250, cy: 192 },
    ],
    select: { cx: 192, cy: 112 },
    start: { cx: 244, cy: 112 },
    guide: { cx: 220, cy: 78 },
  };
}

function pressed(buttons: readonly PadButton[], i: number) {
  return Boolean(buttons[i]?.pressed);
}

function value(buttons: readonly PadButton[], i: number) {
  return buttons[i]?.value ?? 0;
}

export function ControllerDiagram({
  buttons,
  axes,
  brand,
}: {
  buttons: readonly PadButton[];
  axes: readonly number[];
  brand: PadBrand;
}) {
  const face = FACE_GLYPHS[brand];
  const shoulder = SHOULDER_GLYPHS[brand];
  const l = layoutFor(brand);

  return (
    <svg
      viewBox="0 0 440 304"
      className="h-auto w-full max-w-[580px]"
      role="img"
      aria-label="Controller layout with pressed inputs highlighted"
    >
      {/* Shoulders first: the body is drawn over their lower edge so they read
          as sitting behind it rather than floating above. */}
      <Trigger x={84} y={16} label={shoulder[2]} value={value(buttons, 6)} />
      <Trigger x={292} y={16} label={shoulder[3]} value={value(buttons, 7)} />
      <Bumper x={78} y={44} label={shoulder[0]} on={pressed(buttons, 4)} />
      <Bumper x={286} y={44} label={shoulder[1]} on={pressed(buttons, 5)} />

      <path d={BODY} fill="var(--color-surface)" stroke={EDGE} strokeWidth="2.5" />

      {l.touchpad && (
        <g>
          <rect
            x={l.touchpad.x}
            y={l.touchpad.y}
            width={l.touchpad.w}
            height={l.touchpad.h}
            rx={10}
            fill={pressed(buttons, 17) ? ON : WELL}
            stroke={EDGE}
            strokeWidth="1.5"
          />
          <text
            x={l.touchpad.x + l.touchpad.w / 2}
            y={l.touchpad.y + l.touchpad.h / 2 + 4}
            textAnchor="middle"
            fontSize="11"
            fontWeight="500"
            fill={pressed(buttons, 17) ? "#fff" : "var(--color-faint)"}
          >
            touchpad
          </text>
        </g>
      )}

      <DPad
        cx={l.dpad.cx}
        cy={l.dpad.cy}
        up={pressed(buttons, 12)}
        down={pressed(buttons, 13)}
        left={pressed(buttons, 14)}
        right={pressed(buttons, 15)}
      />

      <FaceButton cx={l.face.cx} cy={l.face.cy + FACE_SPREAD} glyph={face[0]} on={pressed(buttons, 0)} />
      <FaceButton cx={l.face.cx + FACE_SPREAD} cy={l.face.cy} glyph={face[1]} on={pressed(buttons, 1)} />
      <FaceButton cx={l.face.cx - FACE_SPREAD} cy={l.face.cy} glyph={face[2]} on={pressed(buttons, 2)} />
      <FaceButton cx={l.face.cx} cy={l.face.cy - FACE_SPREAD} glyph={face[3]} on={pressed(buttons, 3)} />

      <SmallButton cx={l.select.cx} cy={l.select.cy} on={pressed(buttons, 8)} />
      <SmallButton cx={l.start.cx} cy={l.start.cy} on={pressed(buttons, 9)} />
      <SmallButton cx={l.guide.cx} cy={l.guide.cy} r={13} on={pressed(buttons, 16)} />

      <Stick
        cx={l.sticks[0].cx}
        cy={l.sticks[0].cy}
        dx={(axes[0] ?? 0) * STICK_TRAVEL}
        dy={(axes[1] ?? 0) * STICK_TRAVEL}
        on={pressed(buttons, 10)}
      />
      <Stick
        cx={l.sticks[1].cx}
        cy={l.sticks[1].cy}
        dx={(axes[2] ?? 0) * STICK_TRAVEL}
        dy={(axes[3] ?? 0) * STICK_TRAVEL}
        on={pressed(buttons, 11)}
      />
    </svg>
  );
}

function Trigger({ x, y, label, value }: { x: number; y: number; label: string; value: number }) {
  const w = 64;
  const h = 26;
  const fill = Math.max(0, Math.min(1, value));
  const clipId = `trigger-clip-${x}`;
  return (
    <g>
      <clipPath id={clipId}>
        <rect x={x} y={y} width={w} height={h} rx={13} />
      </clipPath>
      <rect x={x} y={y} width={w} height={h} rx={13} fill={OFF} stroke={EDGE} strokeWidth="1.5" />
      <rect
        x={x}
        y={y + h * (1 - fill)}
        width={w}
        height={h * fill}
        fill={ON}
        clipPath={`url(#${clipId})`}
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + 4.5}
        textAnchor="middle"
        fontSize="13"
        fontWeight="600"
        fill={fill > 0.55 ? "#fff" : "var(--color-muted)"}
      >
        {label}
      </text>
    </g>
  );
}

function Bumper({ x, y, label, on }: { x: number; y: number; label: string; on: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={76} height={26} rx={13} fill={on ? ON : OFF} stroke={EDGE} strokeWidth="1.5" />
      <text
        x={x + 38}
        y={y + 17}
        textAnchor="middle"
        fontSize="12"
        fontWeight="600"
        fill={on ? "#fff" : "var(--color-muted)"}
      >
        {label}
      </text>
    </g>
  );
}

function FaceButton({ cx, cy, glyph, on }: { cx: number; cy: number; glyph: string; on: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={FACE_R} fill={on ? ON : OFF} stroke={EDGE} strokeWidth="1.5" />
      <text
        x={cx}
        y={cy + 5}
        textAnchor="middle"
        fontSize="14"
        fontWeight="600"
        fill={on ? "#fff" : "var(--color-muted)"}
      >
        {glyph}
      </text>
    </g>
  );
}

function SmallButton({ cx, cy, r = 8, on }: { cx: number; cy: number; r?: number; on: boolean }) {
  return <circle cx={cx} cy={cy} r={r} fill={on ? ON : OFF} stroke={EDGE} strokeWidth="1.5" />;
}

function DPad({
  cx,
  cy,
  up,
  down,
  left,
  right,
}: {
  cx: number;
  cy: number;
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}) {
  const half = DPAD_HALF;
  const arm = DPAD_ARM;
  // Each arm runs from the far end of its stem through to the far side of the
  // centre square, so the four rectangles meet instead of leaving a gap.
  const span = arm + half * 2;
  return (
    <g stroke={EDGE} strokeWidth="1.5">
      <rect x={cx - half} y={cy - half - arm} width={half * 2} height={span} rx={5} fill={up ? ON : OFF} />
      <rect x={cx - half} y={cy - half} width={half * 2} height={span} rx={5} fill={down ? ON : OFF} />
      <rect x={cx - half - arm} y={cy - half} width={span} height={half * 2} rx={5} fill={left ? ON : OFF} />
      <rect x={cx - half} y={cy - half} width={span} height={half * 2} rx={5} fill={right ? ON : OFF} />
      <rect
        x={cx - half + 1}
        y={cy - half + 1}
        width={half * 2 - 2}
        height={half * 2 - 2}
        fill={OFF}
        stroke="none"
      />
      <circle cx={cx} cy={cy} r={3} fill="none" stroke="var(--color-faint)" strokeWidth="1" />
    </g>
  );
}

function Stick({
  cx,
  cy,
  dx,
  dy,
  on,
}: {
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  on: boolean;
}) {
  return (
    <g>
      {/* Recessed well, then the dashed travel limit, then the cap itself. */}
      <circle cx={cx} cy={cy} r={STICK_WELL_R} fill={WELL} stroke={EDGE} strokeWidth="1.5" />
      <circle
        cx={cx}
        cy={cy}
        r={STICK_WELL_R - 6}
        fill="none"
        stroke="var(--color-border)"
        strokeDasharray="3 4"
      />
      <circle
        cx={cx + dx}
        cy={cy + dy}
        r={STICK_CAP_R}
        fill={on ? ON : OFF}
        stroke={on ? ON : EDGE}
        strokeWidth="1.5"
      />
      <circle
        cx={cx + dx}
        cy={cy + dy}
        r={STICK_CAP_R - 7}
        fill="none"
        stroke={on ? "#fff" : "var(--color-faint)"}
        strokeWidth="1.5"
      />
    </g>
  );
}
