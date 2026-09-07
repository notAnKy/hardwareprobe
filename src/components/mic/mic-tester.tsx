"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Notice, Panel, Stat, Toggle } from "@/components/ui";
import { useDprCanvas } from "@/hooks/use-canvas";
import { useRafLoop } from "@/hooks/use-raf-loop";
import { useThemeColors, withAlpha } from "@/lib/theme";

type Constraints = {
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
};

type TrackInfo = {
  label: string;
  sampleRate: number;
  channelCount: number;
  deviceId: string;
  applied: Constraints;
};

type Levels = {
  rms: number;
  peak: number;
  clipping: boolean;
};

const SILENT: Levels = { rms: 0, peak: 0, clipping: false };

/** dBFS from a 0..1 amplitude, floored so the meter has a bottom. */
function toDb(amplitude: number): number {
  return amplitude <= 0.00001 ? -100 : Math.max(-100, 20 * Math.log10(amplitude));
}

/** Maps -60..0 dBFS onto 0..1 for the meter. */
function meterFraction(db: number): number {
  return Math.max(0, Math.min(1, (db + 60) / 60));
}

export function MicTester() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string>("");
  const [constraints, setConstraints] = useState<Constraints>({
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  });
  const [info, setInfo] = useState<TrackInfo | null>(null);
  const [levels, setLevels] = useState<Levels>(SILENT);
  const [peakHold, setPeakHold] = useState(-100);
  const [recording, setRecording] = useState(false);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const analyserRef = useRef<AnalyserNode | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timeData = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const freqData = useRef<Uint8Array<ArrayBuffer> | null>(null);
  // The live stream is mirrored into a ref so teardown can stay dependency-free.
  // Closing over the `stream` state instead would make the unmount cleanup
  // re-run on every stream change and kill the device right after opening it.
  const streamRef = useRef<MediaStream | null>(null);
  const clipUrlRef = useRef<string | null>(null);

  const teardown = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void contextRef.current?.close();
    contextRef.current = null;
    analyserRef.current = null;
  }, []);

  const stop = useCallback(() => {
    teardown();
    setStream(null);
    setInfo(null);
    setLevels(SILENT);
    setPeakHold(-100);
    setRecording(false);
  }, [teardown]);

  const start = useCallback(
    async (id?: string) => {
      setError(null);
      setStarting(true);
      try {
        teardown();

        const next = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: id ? { exact: id } : undefined,
            echoCancellation: constraints.echoCancellation,
            noiseSuppression: constraints.noiseSuppression,
            autoGainControl: constraints.autoGainControl,
          },
        });

        const context = new AudioContext();
        const source = context.createMediaStreamSource(next);
        const analyser = context.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.75;
        source.connect(analyser);
        // Deliberately not connected to the destination: routing the mic to the
        // speakers is a feedback loop, and the recorder gives a safer playback.

        contextRef.current = context;
        analyserRef.current = analyser;
        timeData.current = new Uint8Array(new ArrayBuffer(analyser.fftSize));
        freqData.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

        const track = next.getAudioTracks()[0];
        const settings = track.getSettings();
        setInfo({
          label: track.label || "Microphone",
          sampleRate: settings.sampleRate ?? context.sampleRate,
          channelCount: settings.channelCount ?? 1,
          deviceId: settings.deviceId ?? "",
          applied: {
            echoCancellation: Boolean(settings.echoCancellation),
            noiseSuppression: Boolean(settings.noiseSuppression),
            autoGainControl: Boolean(settings.autoGainControl),
          },
        });
        setDeviceId(settings.deviceId ?? "");
        streamRef.current = next;
        setStream(next);
        setPeakHold(-100);

        // Labels are blank until permission is granted, so the list is only
        // worth reading once a stream exists.
        const all = await navigator.mediaDevices.enumerateDevices();
        setDevices(all.filter((d) => d.kind === "audioinput"));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.name === "NotAllowedError"
              ? "Microphone access was denied. Allow it in the browser's site permissions and try again."
              : err.name === "NotFoundError"
                ? "No microphone was found on this machine."
                : err.message
            : "Could not open the microphone.",
        );
      } finally {
        setStarting(false);
      }
    },
    [constraints, teardown],
  );

  // Runs only on unmount: `teardown` has no dependencies of its own.
  useEffect(() => teardown, [teardown]);

  useRafLoop(() => {
    const analyser = analyserRef.current;
    const time = timeData.current;
    const freq = freqData.current;
    if (!analyser || !time || !freq) return;

    analyser.getByteTimeDomainData(time);
    analyser.getByteFrequencyData(freq);

    let sumSquares = 0;
    let peak = 0;
    let clipping = false;
    for (let i = 0; i < time.length; i++) {
      const sample = (time[i] - 128) / 128;
      sumSquares += sample * sample;
      const abs = Math.abs(sample);
      if (abs > peak) peak = abs;
      if (time[i] === 0 || time[i] === 255) clipping = true;
    }

    const rms = Math.sqrt(sumSquares / time.length);
    setLevels({ rms, peak, clipping });
    setPeakHold((prev) => {
      const db = toDb(peak);
      // Fall slowly so a transient stays readable, rise instantly.
      return db > prev ? db : Math.max(-100, prev - 0.4);
    });
  }, Boolean(stream));

  const record = () => {
    if (!stream) return;
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
      return;
    }
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    recorder.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
      if (clipUrlRef.current) URL.revokeObjectURL(clipUrlRef.current);
      clipUrlRef.current = url;
      setClipUrl(url);
      setRecording(false);
    };
    recorderRef.current = recorder;
    recorder.start();
    setRecording(true);
    // Long enough to say a sentence, short enough not to be forgotten.
    window.setTimeout(() => recorder.state === "recording" && recorder.stop(), 6000);
  };

  const rmsDb = toDb(levels.rms);
  const peakDb = toDb(levels.peak);

  return (
    <div className="space-y-4">
      {error && (
        <Notice tone="bad" title="Microphone unavailable">
          {error}
        </Notice>
      )}

      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant={stream ? "danger" : "primary"} onClick={() => (stream ? stop() : void start())} disabled={starting}>
            {starting ? "Requesting…" : stream ? "Stop microphone" : "Start microphone"}
          </Button>

          {devices.length > 0 && (
            <label className="flex items-center gap-2 text-[13px]">
              <span className="text-muted">Input</span>
              <select
                value={deviceId}
                onChange={(e) => {
                  setDeviceId(e.target.value);
                  void start(e.target.value);
                }}
                className="max-w-64 rounded-lg border border-border-strong bg-surface-2 px-2.5 py-1.5 text-[13px] text-text"
              >
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Microphone ${d.deviceId.slice(0, 6)}`}
                  </option>
                ))}
              </select>
            </label>
          )}

          {stream && (
            <Button onClick={record} variant={recording ? "danger" : "secondary"}>
              {recording ? "Stop recording" : "Record 6 seconds"}
            </Button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4">
          {(
            [
              ["echoCancellation", "Echo cancellation"],
              ["noiseSuppression", "Noise suppression"],
              ["autoGainControl", "Auto gain"],
            ] as const
          ).map(([key, label]) => (
            <Toggle
              key={key}
              checked={constraints[key]}
              onChange={(on) => {
                const next = { ...constraints, [key]: on };
                setConstraints(next);
                if (stream) void start(deviceId || undefined);
              }}
              label={label}
              hint="Restarts the stream with the new constraint"
            />
          ))}
        </div>

        {info && (
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-t border-border pt-4">
            <Stat label="Device" value={info.label} title={info.label} />
            <Stat label="Sample rate" value={`${(info.sampleRate / 1000).toFixed(1)} kHz`} />
            <Stat label="Channels" value={info.channelCount} />
            <Stat
              label="Processing applied"
              value={
                [
                  info.applied.echoCancellation && "AEC",
                  info.applied.noiseSuppression && "NS",
                  info.applied.autoGainControl && "AGC",
                ]
                  .filter(Boolean)
                  .join(" · ") || "none"
              }
            />
          </div>
        )}
      </Panel>

      {!stream && !error && (
        <div className="panel flex flex-col items-center gap-4 px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-accent ring-1 ring-border">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="9" y="2.5" width="6" height="11.5" rx="3" />
              <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" />
            </svg>
          </span>
          <div className="max-w-md space-y-2">
            <h2 className="text-lg font-semibold tracking-tight">Microphone is off</h2>
            <p className="text-[13px] leading-relaxed text-muted">
              Start the microphone to see its live waveform, frequency spectrum and input
              level. Audio is analysed in the page and never sent anywhere.
            </p>
          </div>
        </div>
      )}

      {stream && (
        <>
          <Panel title="Input level" subtitle="Speak at your normal volume">
            <LevelMeter rmsDb={rmsDb} peakDb={peakDb} holdDb={peakHold} clipping={levels.clipping} />
            <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
              <Stat label="RMS" value={`${rmsDb.toFixed(1)} dBFS`} tone={rmsDb > -50 ? "good" : "default"} />
              <Stat label="Peak" value={`${peakDb.toFixed(1)} dBFS`} />
              <Stat label="Peak hold" value={`${peakHold.toFixed(1)} dBFS`} />
              <Stat
                label="Status"
                value={levels.clipping ? "Clipping" : rmsDb < -55 ? "Very quiet" : "Healthy"}
                tone={levels.clipping ? "bad" : rmsDb < -55 ? "warn" : "good"}
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-faint">
              Speech should sit around -20 dBFS with peaks below -6. Nothing moving at all
              points at a muted device or the wrong input; constant clipping means the
              input gain is too high.
            </p>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Waveform" subtitle="Time domain, one buffer">
              <Waveform data={timeData} analyser={analyserRef} />
            </Panel>
            <Panel title="Spectrum" subtitle="Frequency content, 0 to 12 kHz">
              <Spectrum data={freqData} analyser={analyserRef} sampleRate={info?.sampleRate ?? 48000} />
            </Panel>
          </div>
        </>
      )}

      {clipUrl && (
        <Panel title="Recording" subtitle="Played back locally from memory">
          <audio controls src={clipUrl} className="w-full" />
          <p className="mt-3 text-xs text-faint">
            If the recording sounds thin or distant, try turning off noise suppression and
            auto gain above and record again.
          </p>
        </Panel>
      )}
    </div>
  );
}

function LevelMeter({
  rmsDb,
  peakDb,
  holdDb,
  clipping,
}: {
  rmsDb: number;
  peakDb: number;
  holdDb: number;
  clipping: boolean;
}) {
  return (
    <div>
      <div className="relative h-7 w-full overflow-hidden rounded-lg bg-surface-3">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-good via-good to-warn transition-[width] duration-75"
          style={{ width: `${meterFraction(rmsDb) * 100}%` }}
        />
        <div
          className="absolute inset-y-0 w-0.5 bg-text/70"
          style={{ left: `${meterFraction(peakDb) * 100}%` }}
        />
        <div
          className={`absolute inset-y-0 w-0.5 ${clipping ? "bg-bad" : "bg-accent"}`}
          style={{ left: `${meterFraction(holdDb) * 100}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-faint">
        {["-60", "-48", "-36", "-24", "-12", "0 dB"].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
}

function Waveform({
  data,
  analyser,
}: {
  data: React.RefObject<Uint8Array<ArrayBuffer> | null>;
  analyser: React.RefObject<AnalyserNode | null>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const colors = useThemeColors();

  useDprCanvas(ref, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = withAlpha(colors.border, 0.9);
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const buffer = data.current;
    if (!buffer || !analyser.current) return;

    ctx.beginPath();
    const step = w / buffer.length;
    for (let i = 0; i < buffer.length; i++) {
      const y = h / 2 - ((buffer[i] - 128) / 128) * (h / 2 - 4);
      if (i === 0) ctx.moveTo(0, y);
      else ctx.lineTo(i * step, y);
    }
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  return <canvas ref={ref} className="h-40 w-full rounded-lg bg-surface-2" />;
}

function Spectrum({
  data,
  analyser,
  sampleRate,
}: {
  data: React.RefObject<Uint8Array<ArrayBuffer> | null>;
  analyser: React.RefObject<AnalyserNode | null>;
  sampleRate: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const colors = useThemeColors();

  useDprCanvas(ref, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const buffer = data.current;
    if (!buffer || !analyser.current) return;

    // Only the lower part of the spectrum carries voice, so showing all the way
    // to Nyquist would waste most of the width on silence.
    const nyquist = sampleRate / 2;
    const bins = Math.max(1, Math.floor((12000 / nyquist) * buffer.length));
    const barWidth = w / bins;

    for (let i = 0; i < bins; i++) {
      const value = buffer[i] / 255;
      const barHeight = value * h;
      ctx.fillStyle = withAlpha(value > 0.75 ? colors.warn : colors.accent, 0.35 + value * 0.65);
      ctx.fillRect(i * barWidth, h - barHeight, Math.max(1, barWidth - 0.5), barHeight);
    }

    ctx.fillStyle = colors.faint;
    ctx.font = "10px ui-monospace, monospace";
    for (const khz of [2, 4, 6, 8, 10]) {
      ctx.fillText(`${khz}k`, (khz / 12) * w + 2, h - 4);
    }
  });

  return <canvas ref={ref} className="h-40 w-full rounded-lg bg-surface-2" />;
}
