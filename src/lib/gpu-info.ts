export type WebGLReport = {
  version: "webgl2" | "webgl";
  /** What the driver reports once WEBGL_debug_renderer_info is available. */
  unmaskedVendor: string | null;
  unmaskedRenderer: string | null;
  vendor: string;
  renderer: string;
  shadingLanguage: string;
  glVersion: string;
  maxTextureSize: number;
  maxCubeMapSize: number;
  maxRenderBufferSize: number;
  maxViewportDims: [number, number];
  maxTextureUnits: number;
  maxVertexAttribs: number;
  maxVaryingVectors: number;
  maxFragmentUniforms: number;
  maxSamples: number | null;
  antialias: boolean;
  extensions: string[];
};

export type WebGPUReport = {
  vendor: string;
  architecture: string;
  device: string;
  description: string;
  features: string[];
  limits: Record<string, number>;
};

export type GpuSupport = {
  webgl: WebGLReport | null;
  webglError: string | null;
  /** null while still resolving, since adapter lookup is async. */
  webgpu: WebGPUReport | null;
  webgpuError: string | null;
};

/**
 * Collects WebGL identity and limits. The context is created on a throwaway
 * canvas and released immediately, so it never counts against the browser's
 * live-context budget while the page is running a stress test.
 */
export function readWebGL(): { report: WebGLReport | null; error: string | null } {
  if (typeof document === "undefined") return { report: null, error: null };

  const canvas = document.createElement("canvas");
  const gl2 = canvas.getContext("webgl2");
  const gl = (gl2 ?? canvas.getContext("webgl")) as WebGL2RenderingContext | WebGLRenderingContext | null;

  if (!gl) {
    return {
      report: null,
      error:
        "No WebGL context could be created. Hardware acceleration may be disabled, or the GPU is on the browser's blocklist.",
    };
  }

  const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
  const num = (p: GLenum) => (gl.getParameter(p) as number) ?? 0;
  const str = (p: GLenum) => String(gl.getParameter(p) ?? "unknown");

  const report: WebGLReport = {
    version: gl2 ? "webgl2" : "webgl",
    unmaskedVendor: debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)) : null,
    unmaskedRenderer: debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : null,
    vendor: str(gl.VENDOR),
    renderer: str(gl.RENDERER),
    shadingLanguage: str(gl.SHADING_LANGUAGE_VERSION),
    glVersion: str(gl.VERSION),
    maxTextureSize: num(gl.MAX_TEXTURE_SIZE),
    maxCubeMapSize: num(gl.MAX_CUBE_MAP_TEXTURE_SIZE),
    maxRenderBufferSize: num(gl.MAX_RENDERBUFFER_SIZE),
    maxViewportDims: Array.from(gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array) as [number, number],
    maxTextureUnits: num(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),
    maxVertexAttribs: num(gl.MAX_VERTEX_ATTRIBS),
    maxVaryingVectors: num(gl.MAX_VARYING_VECTORS),
    maxFragmentUniforms: num(gl.MAX_FRAGMENT_UNIFORM_VECTORS),
    maxSamples: gl2 ? num(gl2.MAX_SAMPLES) : null,
    antialias: Boolean(gl.getContextAttributes()?.antialias),
    extensions: (gl.getSupportedExtensions() ?? []).slice().sort(),
  };

  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return { report, error: null };
}

type AdapterInfoLike = {
  vendor?: string;
  architecture?: string;
  device?: string;
  description?: string;
};

/**
 * WebGPU is not in this TypeScript release's lib.dom, and the full @webgpu/types
 * package would be a dependency for four fields. Only what is read is declared.
 */
type AdapterLike = {
  features: Iterable<string>;
  limits: Record<string, number>;
  info?: AdapterInfoLike;
  requestAdapterInfo?: () => Promise<AdapterInfoLike>;
};

type GpuLike = {
  requestAdapter: (options?: { powerPreference?: string }) => Promise<AdapterLike | null>;
};

/** Reads the WebGPU adapter, which names the real device on most drivers. */
export async function readWebGPU(): Promise<{ report: WebGPUReport | null; error: string | null }> {
  const gpu = (navigator as Navigator & { gpu?: GpuLike }).gpu;
  if (!gpu) {
    return { report: null, error: "This browser does not expose WebGPU." };
  }

  try {
    const adapter = await gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) {
      return { report: null, error: "WebGPU is present but no adapter was returned." };
    }

    // Older builds expose requestAdapterInfo(); newer ones a plain `info` field.
    const info: AdapterInfoLike = (await adapter.requestAdapterInfo?.()) ?? adapter.info ?? {};

    // GPUSupportedLimits is a platform object, so its values are only reachable
    // through a for-in over the prototype rather than Object.entries.
    const limits: Record<string, number> = {};
    for (const key in adapter.limits) {
      const value = adapter.limits[key];
      if (typeof value === "number") limits[key] = value;
    }

    return {
      report: {
        vendor: info.vendor || "unknown",
        architecture: info.architecture || "unknown",
        device: info.device || "unknown",
        description: info.description || "",
        features: Array.from(adapter.features).sort(),
        limits,
      },
      error: null,
    };
  } catch (err) {
    return { report: null, error: err instanceof Error ? err.message : "WebGPU adapter request failed." };
  }
}

/** Splits camelCase limit names into readable words. */
export function humanizeLimit(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
}

const UNITS = ["B", "KB", "MB", "GB", "TB"];

export function formatBytes(value: number): string {
  let n = value;
  let unit = 0;
  while (n >= 1024 && unit < UNITS.length - 1) {
    n /= 1024;
    unit++;
  }
  return `${n >= 100 || unit === 0 ? n.toFixed(0) : n.toFixed(1)} ${UNITS[unit]}`;
}
