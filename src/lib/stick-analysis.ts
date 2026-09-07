export type StickSample = { x: number; y: number };

export type CircularityStats = {
  /** Samples that were far enough out to count as riding the gate. */
  samples: number;
  /** Fraction of the 72 angular bins the stick actually reached, 0..1. */
  coverage: number;
  minRadius: number;
  maxRadius: number;
  meanRadius: number;
  /** (max - min) / max across reached bins: how out-of-round the gate is. */
  deviation: number;
  /** How far past 1.0 the stick reported, if at all. */
  overshoot: number;
  /** 0..100 roundness, only meaningful once coverage is high. */
  score: number;
};

const BINS = 72;
/** Below this radius the stick is being moved, not held against the gate. */
export const GATE_THRESHOLD = 0.5;

export const EMPTY_CIRCULARITY: CircularityStats = {
  samples: 0,
  coverage: 0,
  minRadius: 0,
  maxRadius: 0,
  meanRadius: 0,
  deviation: 0,
  overshoot: 0,
  score: 0,
};

/**
 * Measures how round the stick's outer travel is. A healthy stick traces a
 * circle of near-constant radius; a worn or square-gated one shows a large
 * spread between its minimum and maximum reach.
 *
 * Radii are binned by angle and reduced with max rather than mean, because the
 * user sweeps through every angle at varying speed and only the furthest reach
 * in each direction describes the gate.
 */
export function analyzeCircularity(samples: readonly StickSample[]): CircularityStats {
  const bins = new Float64Array(BINS);
  let counted = 0;
  let overshoot = 0;

  for (const s of samples) {
    const r = Math.hypot(s.x, s.y);
    if (r > overshoot) overshoot = r;
    if (r < GATE_THRESHOLD) continue;
    counted++;
    let angle = Math.atan2(s.y, s.x);
    if (angle < 0) angle += Math.PI * 2;
    const bin = Math.min(BINS - 1, Math.floor((angle / (Math.PI * 2)) * BINS));
    if (r > bins[bin]) bins[bin] = r;
  }

  let reached = 0;
  let min = Infinity;
  let max = 0;
  let sum = 0;
  for (let i = 0; i < BINS; i++) {
    const r = bins[i];
    if (r <= 0) continue;
    reached++;
    sum += r;
    if (r < min) min = r;
    if (r > max) max = r;
  }

  if (reached === 0) return { ...EMPTY_CIRCULARITY, overshoot: Math.max(0, overshoot - 1) };

  const deviation = max > 0 ? (max - min) / max : 0;
  const coverage = reached / BINS;
  // A partial sweep cannot prove roundness, so coverage scales the score.
  const score = Math.round(Math.max(0, Math.min(1, 1 - deviation)) * coverage * 100);

  return {
    samples: counted,
    coverage,
    minRadius: min,
    maxRadius: max,
    meanRadius: sum / reached,
    deviation,
    overshoot: Math.max(0, overshoot - 1),
    score,
  };
}

export type RestStats = {
  samples: number;
  /** Largest distance from centre seen while the stick was left alone. */
  maxDrift: number;
  meanDrift: number;
  /** Mean resting position, which is where a mis-centred stick parks. */
  centerX: number;
  centerY: number;
};

export const EMPTY_REST: RestStats = {
  samples: 0,
  maxDrift: 0,
  meanDrift: 0,
  centerX: 0,
  centerY: 0,
};

/** Resting-position statistics, for finding stick drift and off-centre springs. */
export function analyzeRest(samples: readonly StickSample[]): RestStats {
  if (samples.length === 0) return EMPTY_REST;
  let maxDrift = 0;
  let sumDrift = 0;
  let sx = 0;
  let sy = 0;
  for (const s of samples) {
    const r = Math.hypot(s.x, s.y);
    if (r > maxDrift) maxDrift = r;
    sumDrift += r;
    sx += s.x;
    sy += s.y;
  }
  return {
    samples: samples.length,
    maxDrift,
    meanDrift: sumDrift / samples.length,
    centerX: sx / samples.length,
    centerY: sy / samples.length,
  };
}

/** Verdict wording shared by the drift readout and its colour. */
export function driftVerdict(maxDrift: number): { label: string; tone: "good" | "warn" | "bad" } {
  if (maxDrift <= 0.02) return { label: "Centred", tone: "good" };
  if (maxDrift <= 0.06) return { label: "Slight offset", tone: "good" };
  if (maxDrift <= 0.15) return { label: "Noticeable drift", tone: "warn" };
  return { label: "Heavy drift", tone: "bad" };
}
