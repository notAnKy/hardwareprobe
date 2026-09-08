"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SourceKind = "sine" | "square" | "triangle" | "sawtooth" | "white" | "pink";

export const WAVEFORMS: { id: SourceKind; name: string; hint: string }[] = [
  { id: "sine", name: "Sine", hint: "A pure tone, the cleanest way to hear a single frequency" },
  { id: "square", name: "Square", hint: "Harsh and harmonic-rich; makes rattles obvious" },
  { id: "triangle", name: "Triangle", hint: "Softer than square, still harmonically rich" },
  { id: "sawtooth", name: "Sawtooth", hint: "Buzzy, the most demanding of a driver" },
  { id: "white", name: "White noise", hint: "Equal energy per hertz; bright and hissy" },
  { id: "pink", name: "Pink noise", hint: "Equal energy per octave; what the ear hears as balanced" },
];

const isNoise = (kind: SourceKind) => kind === "white" || kind === "pink";

/** Two seconds is long enough that the loop point is not audible. */
const NOISE_SECONDS = 2;

function buildNoise(context: AudioContext, kind: "white" | "pink"): AudioBuffer {
  const length = context.sampleRate * NOISE_SECONDS;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);

  if (kind === "white") {
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // Paul Kellet's economy pink-noise filter: a bank of one-pole filters whose
  // sum falls at roughly 3 dB per octave, which is what "pink" means.
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
  return buffer;
}

export type PlayOptions = {
  kind: SourceKind;
  /** Ignored for noise sources. */
  frequency?: number;
  /** -1 hard left, 0 centre, +1 hard right. */
  pan?: number;
  /** Sweep to this frequency over `sweepSeconds`, exponentially. */
  sweepTo?: number;
  sweepSeconds?: number;
  /** Stop automatically after this long. */
  durationSeconds?: number;
};

export type Levels = { left: number; right: number };

const SILENT: Levels = { left: 0, right: 0 };

/** Ramp applied on every start and stop, so nothing ever clicks. */
const RAMP = 0.03;
/** Level and sweep readouts refresh on a timer, not a frame loop: they are data
 *  readouts rather than animation, and 20 Hz is plenty for a meter. */
const READOUT_MS = 50;

/**
 * One persistent audio graph, reused for every test:
 *
 *   source -> gain -> panner -+-> destination
 *                             +-> splitter -> analyser per channel
 *
 * Source nodes are one-shot in the Web Audio API, so each play builds a fresh
 * one; everything downstream is created once and kept.
 */
export function useAudioOutput() {
  const context = useRef<AudioContext | null>(null);
  const gain = useRef<GainNode | null>(null);
  const panner = useRef<StereoPannerNode | null>(null);
  const analysers = useRef<{ left: AnalyserNode; right: AnalyserNode } | null>(null);
  const source = useRef<AudioScheduledSourceNode | null>(null);
  const noiseBuffers = useRef<Partial<Record<"white" | "pink", AudioBuffer>>>({});
  const stopTimer = useRef<number | null>(null);
  const sweep = useRef<{ from: number; to: number; startedAt: number; seconds: number } | null>(null);
  const scratch = useRef<Float32Array<ArrayBuffer> | null>(null);

  const [playing, setPlaying] = useState(false);
  const [levels, setLevels] = useState<Levels>({ left: 0, right: 0 });
  // Mirrored into state because the context lives in a ref, which render cannot read.
  const [sampleRate, setSampleRate] = useState<number | null>(null);
  const [sweepHz, setSweepHz] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ensure = useCallback(() => {
    if (context.current) return context.current;
    const ctx = new AudioContext();
    const g = ctx.createGain();
    g.gain.value = 0;
    const p = ctx.createStereoPanner();
    const splitter = ctx.createChannelSplitter(2);
    const left = ctx.createAnalyser();
    const right = ctx.createAnalyser();
    left.fftSize = 1024;
    right.fftSize = 1024;

    g.connect(p);
    p.connect(ctx.destination);
    p.connect(splitter);
    splitter.connect(left, 0);
    splitter.connect(right, 1);

    context.current = ctx;
    gain.current = g;
    panner.current = p;
    analysers.current = { left, right };
    scratch.current = new Float32Array(new ArrayBuffer(left.fftSize * 4));
    setSampleRate(ctx.sampleRate);
    return ctx;
  }, []);

  const stop = useCallback(() => {
    if (stopTimer.current) {
      window.clearTimeout(stopTimer.current);
      stopTimer.current = null;
    }
    const ctx = context.current;
    const g = gain.current;
    const node = source.current;
    if (!ctx || !g) return;

    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0, ctx.currentTime + RAMP);
    if (node) {
      // Let the ramp finish before the node goes away, or it clicks.
      try {
        node.stop(ctx.currentTime + RAMP + 0.01);
      } catch {
        // Already stopped; nothing to do.
      }
      source.current = null;
    }
    sweep.current = null;
    setSweepHz(null);
    setPlaying(false);
  }, []);

  const play = useCallback(
    (options: PlayOptions, volume: number) => {
      setError(null);
      let ctx: AudioContext;
      try {
        ctx = ensure();
      } catch {
        setError("This browser would not open an audio context.");
        return;
      }
      // Autoplay policy suspends the context until a gesture; play() is only
      // ever called from a click, so resuming here is safe.
      void ctx.resume().catch(() => {});

      const g = gain.current;
      const p = panner.current;
      if (!g || !p) return;

      // Tear down whatever was playing without waiting for its ramp.
      if (source.current) {
        try {
          source.current.stop();
        } catch {
          // Already stopped.
        }
        source.current = null;
      }
      if (stopTimer.current) window.clearTimeout(stopTimer.current);

      const now = ctx.currentTime;
      p.pan.setValueAtTime(Math.max(-1, Math.min(1, options.pan ?? 0)), now);

      let node: AudioScheduledSourceNode;
      if (isNoise(options.kind)) {
        const kind = options.kind as "white" | "pink";
        noiseBuffers.current[kind] ??= buildNoise(ctx, kind);
        const buffered = ctx.createBufferSource();
        buffered.buffer = noiseBuffers.current[kind]!;
        buffered.loop = true;
        node = buffered;
      } else {
        const osc = ctx.createOscillator();
        osc.type = options.kind as OscillatorType;
        const from = Math.max(20, options.frequency ?? 440);
        osc.frequency.setValueAtTime(from, now);
        if (options.sweepTo && options.sweepSeconds) {
          osc.frequency.exponentialRampToValueAtTime(
            Math.max(20, options.sweepTo),
            now + options.sweepSeconds,
          );
          sweep.current = {
            from,
            to: options.sweepTo,
            startedAt: performance.now(),
            seconds: options.sweepSeconds,
          };
        }
        node = osc;
      }

      node.connect(g);
      node.start();
      source.current = node;

      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(volume, now + RAMP);
      setPlaying(true);

      const duration = options.durationSeconds ?? options.sweepSeconds;
      if (duration) {
        stopTimer.current = window.setTimeout(stop, duration * 1000);
      }
    },
    [ensure, stop],
  );

  const setFrequency = useCallback((hz: number) => {
    const ctx = context.current;
    const node = source.current;
    if (!ctx || !node || !("frequency" in node)) return;
    const osc = node as OscillatorNode;
    osc.frequency.cancelScheduledValues(ctx.currentTime);
    // A short glide rather than a jump, so dragging the slider does not click.
    osc.frequency.setTargetAtTime(Math.max(20, hz), ctx.currentTime, 0.01);
  }, []);

  const setPan = useCallback((pan: number) => {
    const ctx = context.current;
    if (!ctx || !panner.current) return;
    panner.current.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime, 0.01);
  }, []);

  const setVolume = useCallback((volume: number) => {
    const ctx = context.current;
    if (!ctx || !gain.current) return;
    gain.current.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
  }, []);

  // Peak level per channel, plus where an active sweep has reached. Nothing is
  // reset when playback stops; the returned levels are zeroed instead, so this
  // effect only ever writes state from its own timer.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const pair = analysers.current;
      const buffer = scratch.current;
      if (!pair || !buffer) return;

      const peak = (node: AnalyserNode) => {
        node.getFloatTimeDomainData(buffer);
        let max = 0;
        for (let i = 0; i < buffer.length; i++) {
          const value = Math.abs(buffer[i]);
          if (value > max) max = value;
        }
        return max;
      };
      setLevels({ left: peak(pair.left), right: peak(pair.right) });

      const s = sweep.current;
      if (s) {
        const progress = Math.min(1, (performance.now() - s.startedAt) / (s.seconds * 1000));
        // The ramp is exponential, so the readout has to be too.
        setSweepHz(s.from * Math.pow(s.to / s.from, progress));
      }
    }, READOUT_MS);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    const timer = stopTimer;
    const node = source;
    const ctx = context;
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
      try {
        node.current?.stop();
      } catch {
        // Already stopped.
      }
      void ctx.current?.close();
    };
  }, []);

  return {
    play,
    stop,
    setFrequency,
    setPan,
    setVolume,
    playing,
    levels: playing ? levels : SILENT,
    sweepHz,
    error,
    sampleRate,
  };
}
