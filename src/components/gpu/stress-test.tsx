"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Slider, Stat } from "@/components/ui";
import { useDprCanvas } from "@/hooks/use-canvas";
import { useThemeColors, withAlpha } from "@/lib/theme";

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

/**
 * A per-pixel escape-time loop. The iteration count is a uniform, so one
 * shader covers the whole load range, and the work is pure ALU: it scales with
 * the GPU rather than with memory bandwidth or driver overhead.
 *
 * The loop is written with a constant bound and a break, because GLSL ES 1.00
 * requires loop conditions it can unroll. Every WebGL implementation accepts it.
 */
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform int uIter;
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  float t = uTime * 0.25;
  vec2 z = uv * 1.4;
  vec2 c = vec2(0.36 * cos(t) - 0.4, 0.36 * sin(t * 0.8));
  vec3 col = vec3(0.0);
  for (int i = 0; i < 1024; i++) {
    if (i >= uIter) break;
    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    float d = dot(z, z);
    col += vec3(0.5, 0.75, 1.7) / (0.6 + 30.0 * abs(d - 1.1));
    if (d > 64.0) z = normalize(z) * 0.3;
  }
  // Averaging over the iteration count keeps brightness constant as the load
  // changes, so raising the load reads as slower, not brighter.
  col = col * (26.0 / float(uIter));
  col = col / (1.0 + col);
  gl_FragColor = vec4(pow(col, vec3(0.75)), 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? "unknown error";
    gl.deleteShader(shader);
    throw new Error(log);
  }
  return shader;
}

export type RunStats = {
  frames: number;
  seconds: number;
  avgFps: number;
  minFps: number;
  maxFps: number;
  /** FPS at the 99th-percentile frame time: the stutter the eye actually notices. */
  onePercentLow: number;
};

const EMPTY_STATS: RunStats = {
  frames: 0,
  seconds: 0,
  avgFps: 0,
  minFps: 0,
  maxFps: 0,
  onePercentLow: 0,
};

function summarize(times: number[]): RunStats {
  if (times.length === 0) return EMPTY_STATS;
  const total = times.reduce((a, b) => a + b, 0);
  const sorted = times.slice().sort((a, b) => a - b);
  const worst = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))];
  return {
    frames: times.length,
    seconds: total / 1000,
    avgFps: 1000 / (total / times.length),
    minFps: 1000 / sorted[sorted.length - 1],
    maxFps: 1000 / sorted[0],
    onePercentLow: 1000 / worst,
  };
}

/** Rolling frame-time plot, so a stutter is visible rather than averaged away. */
function FrameGraph({ history }: { history: React.RefObject<number[]> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const colors = useThemeColors();

  // Not memoised: the draw closure is stored in a ref that refreshes after each
  // commit, so re-creating it per render is both correct and cheaper than
  // keeping a dependency list in sync.
  useDprCanvas(ref, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const data = history.current;

    // 60fps and 30fps guides give the plot a fixed sense of scale.
    const ceiling = 50;
    const yFor = (ms: number) => h - Math.min(1, ms / ceiling) * h;

    ctx.strokeStyle = withAlpha(colors.border, 0.9);
    ctx.setLineDash([3, 4]);
    for (const ms of [16.67, 33.33]) {
      ctx.beginPath();
      ctx.moveTo(0, yFor(ms));
      ctx.lineTo(w, yFor(ms));
      ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.fillStyle = colors.faint;
    ctx.font = "10px ui-monospace, monospace";
    ctx.fillText("60fps", 4, yFor(16.67) - 3);
    ctx.fillText("30fps", 4, yFor(33.33) - 3);

    if (data.length < 2) return;
    const start = Math.max(0, data.length - w);
    const visible = data.slice(start);
    const step = w / Math.max(1, visible.length - 1);

    ctx.beginPath();
    ctx.moveTo(0, h);
    visible.forEach((ms, i) => ctx.lineTo(i * step, yFor(ms)));
    ctx.lineTo((visible.length - 1) * step, h);
    ctx.closePath();
    ctx.fillStyle = withAlpha(colors.accent, 0.16);
    ctx.fill();

    ctx.beginPath();
    visible.forEach((ms, i) => {
      const y = yFor(ms);
      if (i === 0) ctx.moveTo(0, y);
      else ctx.lineTo(i * step, y);
    });
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  });

  return <canvas ref={ref} className="h-28 w-full rounded-lg bg-surface-2" />;
}

export function StressTest() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [iterations, setIterations] = useState(120);
  const [scale, setScale] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(EMPTY_STATS);
  const [result, setResult] = useState<RunStats | null>(null);
  const [autoSeconds, setAutoSeconds] = useState<number | null>(null);

  const history = useRef<number[]>([]);
  // Held in a ref so the sliders retune a run in progress without tearing the
  // GL context down; written after commit rather than during render.
  const settings = useRef({ iterations, scale });
  useEffect(() => {
    settings.current = { iterations, scale };
  }, [iterations, scale]);

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = (canvas.getContext("webgl2", { antialias: false, powerPreference: "high-performance" }) ??
      canvas.getContext("webgl", { antialias: false })) as WebGLRenderingContext | null;

    if (!gl) {
      setError("Could not create a WebGL context for the stress test.");
      setRunning(false);
      return;
    }

    let program: WebGLProgram | null = null;
    try {
      const vs = compile(gl, gl.VERTEX_SHADER, VERT);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      program = gl.createProgram();
      if (!program) throw new Error("Could not create program");
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? "Shader link failed");
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Shader compilation failed.");
      setRunning(false);
      return;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    // One oversized triangle covers the viewport with no seam down the middle.
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uIter = gl.getUniformLocation(program, "uIter");

    history.current = [];

    const started = performance.now();
    let last = started;
    let lastReport = started;
    let raf = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr * settings.current.scale));
      const h = Math.max(1, Math.round(rect.height * dpr * settings.current.scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uTime, (now - started) / 1000);
      gl.uniform1i(uIter, settings.current.iterations);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const dt = now - last;
      last = now;
      // The first frame carries setup cost and would skew every average.
      if (history.current.length > 0 || dt < 200) history.current.push(dt);
      if (history.current.length > 4000) history.current.splice(0, history.current.length - 4000);

      if (now - lastReport > 200) {
        lastReport = now;
        setLive(summarize(history.current));
      }
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      const stats = summarize(history.current);
      if (stats.frames > 10) setResult(stats);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [running]);

  // Timed benchmark: run at a fixed load for a set time, then stop and report.
  useEffect(() => {
    if (!running || autoSeconds === null) return;
    const timer = window.setTimeout(() => {
      setRunning(false);
      setAutoSeconds(null);
    }, autoSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [running, autoSeconds]);

  const shown = running ? live : (result ?? EMPTY_STATS);

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-border bg-surface-2">
        <canvas ref={canvasRef} className="block h-56 w-full sm:h-72" />
        {!running && (
          <div className="absolute inset-0 grid place-items-center bg-bg/70 backdrop-blur-[2px]">
            <div className="text-center">
              <p className="text-[13px] font-medium text-muted">
                {result ? "Run finished" : "Idle"}
              </p>
              <p className="mt-1 text-xs text-faint">
                Start the load to measure sustained frame rate.
              </p>
            </div>
          </div>
        )}
        {running && (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-bg/70 px-2.5 py-1 text-[11px] font-semibold text-good backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-good" />
            RUNNING
          </span>
        )}
      </div>

      <FrameGraph history={history} />

      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-5">
        <Stat label="Average FPS" value={shown.avgFps ? shown.avgFps.toFixed(1) : "--"} tone="accent" />
        <Stat label="1% low" value={shown.onePercentLow ? shown.onePercentLow.toFixed(1) : "--"} />
        <Stat label="Min FPS" value={shown.minFps ? shown.minFps.toFixed(1) : "--"} />
        <Stat label="Max FPS" value={shown.maxFps ? shown.maxFps.toFixed(1) : "--"} />
        <Stat label="Frames" value={shown.frames || "--"} />
      </div>

      <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <Slider
          label="Shader load (iterations per pixel)"
          value={iterations}
          min={10}
          max={1000}
          step={10}
          format={(v) => String(v)}
          onChange={setIterations}
        />
        <Slider
          label="Render scale"
          value={scale}
          min={0.25}
          max={2}
          step={0.25}
          format={(v) => `${v.toFixed(2)}x`}
          onChange={setScale}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant={running ? "danger" : "primary"}
          onClick={() => {
            setAutoSeconds(null);
            if (!running) {
              setResult(null);
              setError(null);
            }
            setRunning((r) => !r);
          }}
        >
          {running ? "Stop" : "Start load"}
        </Button>
        <Button
          onClick={() => {
            setResult(null);
            setError(null);
            setAutoSeconds(15);
            setRunning(true);
          }}
          disabled={running}
        >
          15 second benchmark
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            history.current = [];
            setLive(EMPTY_STATS);
            setResult(null);
          }}
          disabled={running}
        >
          Clear
        </Button>
      </div>

      {error && <p className="text-[13px] text-bad">{error}</p>}

      <p className="text-xs leading-relaxed text-faint">
        The browser caps frame rate at your display&apos;s refresh rate, so a healthy GPU
        sits pinned at that number until the load outgrows it. Raise the iterations until
        the average falls below the refresh rate — that is the point where the GPU, not
        vsync, is deciding the frame time.
      </p>
    </div>
  );
}
