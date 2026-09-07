"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Notice, Panel, Stat } from "@/components/ui";
import {
  formatBytes,
  humanizeLimit,
  readWebGL,
  readWebGPU,
  type WebGPUReport,
} from "@/lib/gpu-info";
import { StressTest } from "./stress-test";

/**
 * Measures the display refresh rate from animation-frame spacing. It stops on a
 * time budget rather than a sample count, because a throttled or backgrounded
 * tab delivers frames too slowly to ever reach a fixed count.
 */
function useRefreshRate() {
  const [hz, setHz] = useState<number | null>(null);

  useEffect(() => {
    const gaps: number[] = [];
    const deadline = performance.now() + 1500;
    let raf = 0;
    let last = performance.now();

    const finish = () => {
      if (gaps.length < 8) {
        setHz(null);
        return;
      }
      gaps.sort((a, b) => a - b);
      setHz(1000 / gaps[Math.floor(gaps.length / 2)]);
    };

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      // Ignore frames the browser skipped, which would halve the estimate.
      if (dt > 1 && dt < 200) gaps.push(dt);
      if (now < deadline && gaps.length < 180) {
        raf = requestAnimationFrame(tick);
        return;
      }
      finish();
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return hz;
}

type DisplayInfo = {
  screen: string;
  dpr: number;
  colorDepth: number;
  cores: number | null;
  memoryGb: number | null;
  hdr: boolean;
  colorGamut: string;
};

function readDisplay(): DisplayInfo {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const gamut = ["rec2020", "p3", "srgb"].find((g) => matchMedia(`(color-gamut: ${g})`).matches);
  return {
    // Some embedded browser views report a zero-sized screen.
    screen: screen.width > 0 ? `${screen.width} x ${screen.height}` : "unknown",
    dpr: window.devicePixelRatio,
    colorDepth: screen.colorDepth,
    cores: nav.hardwareConcurrency ?? null,
    memoryGb: nav.deviceMemory ?? null,
    hdr: matchMedia("(dynamic-range: high)").matches,
    colorGamut: gamut ?? "unknown",
  };
}

/**
 * WebGL identity and display metrics need the DOM and never change while the
 * page is open, so they are read once and served as a cached snapshot. Going
 * through a store rather than a mount effect keeps the server render honest
 * and lets React swap in the real values during hydration.
 */
let cachedWebGL: ReturnType<typeof readWebGL> | null = null;
let cachedDisplay: DisplayInfo | null = null;
const EMPTY_WEBGL = { report: null, error: null } as ReturnType<typeof readWebGL>;

const subscribeToNothing = () => () => {};
const getWebGLSnapshot = () => (cachedWebGL ??= readWebGL());
const getWebGLServerSnapshot = () => EMPTY_WEBGL;
const getDisplaySnapshot = () => (cachedDisplay ??= readDisplay());
const getDisplayServerSnapshot = (): DisplayInfo | null => null;

export function GpuTester() {
  const { report: webgl, error: webglError } = useSyncExternalStore(
    subscribeToNothing,
    getWebGLSnapshot,
    getWebGLServerSnapshot,
  );
  const display = useSyncExternalStore(
    subscribeToNothing,
    getDisplaySnapshot,
    getDisplayServerSnapshot,
  );
  const [webgpu, setWebgpu] = useState<WebGPUReport | null>(null);
  const [webgpuError, setWebgpuError] = useState<string | null>(null);
  const [showExtensions, setShowExtensions] = useState(false);
  const [showLimits, setShowLimits] = useState(false);
  const refreshHz = useRefreshRate();

  // The adapter lookup is async, so its result arrives in a callback rather
  // than synchronously in the effect body.
  useEffect(() => {
    void readWebGPU().then(({ report, error }) => {
      setWebgpu(report);
      setWebgpuError(error);
    });
  }, []);

  // The renderer string is the most useful single line, so promote it.
  const adapterName = useMemo(() => {
    if (webgpu && webgpu.device !== "unknown" && webgpu.device) return webgpu.device;
    if (webgpu?.description) return webgpu.description;
    return webgl?.unmaskedRenderer ?? webgl?.renderer ?? null;
  }, [webgl, webgpu]);

  return (
    <div className="space-y-4">
      <Panel>
        <p className="label">Detected adapter</p>
        <h2 className="mt-1 text-balance text-xl font-semibold tracking-tight">
          {adapterName ?? (webglError ? "No GPU reported" : "Reading…")}
        </h2>
        {webgl?.unmaskedVendor && (
          <p className="mt-1 text-[13px] text-muted">{webgl.unmaskedVendor}</p>
        )}

        {display && (
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-t border-border pt-4">
            <Stat label="Refresh rate" value={refreshHz ? `${refreshHz.toFixed(0)} Hz` : "unavailable"} tone="accent" />
            <Stat label="Screen" value={display.screen} />
            <Stat label="Pixel ratio" value={`${display.dpr}x`} />
            <Stat label="Colour depth" value={`${display.colorDepth}-bit`} />
            <Stat label="Colour gamut" value={display.colorGamut} />
            <Stat label="HDR" value={display.hdr ? "Yes" : "No"} tone={display.hdr ? "good" : "default"} />
            <Stat label="CPU threads" value={display.cores ?? "hidden"} />
            {display.memoryGb && <Stat label="Device memory" value={`${display.memoryGb} GB+`} />}
          </div>
        )}
      </Panel>

      {webglError && (
        <Notice tone="bad" title="WebGL unavailable">
          {webglError}
        </Notice>
      )}

      <Panel title="Load test" subtitle="Sustained shader load with frame-time capture">
        <StressTest />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={webgl ? `WebGL (${webgl.version === "webgl2" ? "2.0" : "1.0"})` : "WebGL"}
          subtitle={webgl?.glVersion}
        >
          {webgl ? (
            <>
              <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Stat label="Renderer" value={webgl.unmaskedRenderer ?? webgl.renderer} title={webgl.unmaskedRenderer ?? webgl.renderer} />
                <Stat label="Vendor" value={webgl.unmaskedVendor ?? webgl.vendor} title={webgl.unmaskedVendor ?? webgl.vendor} />
                <Stat label="Max texture" value={`${webgl.maxTextureSize} px`} />
                <Stat label="Max renderbuffer" value={`${webgl.maxRenderBufferSize} px`} />
                <Stat label="Max viewport" value={webgl.maxViewportDims.join(" x ")} />
                <Stat label="Texture units" value={webgl.maxTextureUnits} />
                <Stat label="Vertex attributes" value={webgl.maxVertexAttribs} />
                <Stat label="Varying vectors" value={webgl.maxVaryingVectors} />
                {webgl.maxSamples !== null && <Stat label="MSAA samples" value={webgl.maxSamples} />}
                <Stat label="Shading language" value={webgl.shadingLanguage} title={webgl.shadingLanguage} />
              </div>

              <button
                type="button"
                onClick={() => setShowExtensions((v) => !v)}
                className="mt-4 w-full border-t border-border pt-3 text-left text-[13px] font-medium text-muted transition hover:text-text"
              >
                {showExtensions ? "Hide" : "Show"} {webgl.extensions.length} extensions
              </button>
              {showExtensions && (
                <ul className="mt-3 grid max-h-64 gap-1 overflow-y-auto rounded-lg bg-surface-2 p-3 text-[11px] text-muted sm:grid-cols-2">
                  {webgl.extensions.map((ext) => (
                    <li key={ext} className="readout truncate" title={ext}>
                      {ext}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="text-[13px] text-faint">{webglError ?? "Reading…"}</p>
          )}
        </Panel>

        <Panel title="WebGPU" subtitle={webgpu ? webgpu.description || "Adapter reported" : undefined}>
          {webgpu ? (
            <>
              <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Stat label="Device" value={webgpu.device || "unknown"} title={webgpu.device} />
                <Stat label="Vendor" value={webgpu.vendor} />
                <Stat label="Architecture" value={webgpu.architecture} />
                <Stat label="Features" value={webgpu.features.length} />
                <Stat
                  label="Max buffer"
                  value={webgpu.limits.maxBufferSize ? formatBytes(webgpu.limits.maxBufferSize) : "--"}
                />
                <Stat
                  label="Max texture 2D"
                  value={webgpu.limits.maxTextureDimension2D ? `${webgpu.limits.maxTextureDimension2D} px` : "--"}
                />
              </div>

              {webgpu.features.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-3">
                  {webgpu.features.map((f) => (
                    <li key={f} className="rounded-md bg-surface-2 px-2 py-1 text-[11px] text-muted">
                      {f}
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={() => setShowLimits((v) => !v)}
                className="mt-4 w-full border-t border-border pt-3 text-left text-[13px] font-medium text-muted transition hover:text-text"
              >
                {showLimits ? "Hide" : "Show"} all {Object.keys(webgpu.limits).length} limits
              </button>
              {showLimits && (
                <dl className="mt-3 max-h-64 space-y-1.5 overflow-y-auto rounded-lg bg-surface-2 p-3 text-[11px]">
                  {Object.entries(webgpu.limits).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-3">
                      <dt className="truncate text-faint">{humanizeLimit(key)}</dt>
                      <dd className="readout shrink-0 text-muted">{value.toLocaleString()}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          ) : (
            <p className="text-[13px] text-faint">{webgpuError ?? "Reading…"}</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
