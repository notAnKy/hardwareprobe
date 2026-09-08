"use client";

import { useState } from "react";
import { Button, Meter, Notice, Panel, Slider, Stat } from "@/components/ui";
import { useAudioOutput, WAVEFORMS, type SourceKind } from "@/hooks/use-audio-output";

/** Frequencies worth checking one at a time, low to the edge of hearing. */
const RANGE_STEPS = [20, 40, 63, 100, 200, 500, 1000, 2000, 4000, 8000, 12000, 14000, 16000, 18000, 20000];

type Heard = "yes" | "no";
type SideResult = Record<"left" | "right", Heard | undefined>;

export function SpeakerTester() {
  const audio = useAudioOutput();
  const [volume, setVolume] = useState(0.15);
  const [waveform, setWaveform] = useState<SourceKind>("sine");
  const [frequency, setFrequency] = useState(440);
  const [sweepSeconds, setSweepSeconds] = useState(12);
  const [sides, setSides] = useState<SideResult>({ left: undefined, right: undefined });
  const [rangeHeard, setRangeHeard] = useState<Record<number, Heard>>({});
  const [activeStep, setActiveStep] = useState<number | null>(null);

  const changeVolume = (next: number) => {
    setVolume(next);
    audio.setVolume(next);
  };

  const changeFrequency = (next: number) => {
    setFrequency(next);
    audio.setFrequency(next);
  };

  const playChannel = (pan: number) => {
    // Pink noise localises far better than a tone: broadband sound is what the
    // ear uses to place a source, which is the whole point of a channel check.
    audio.play({ kind: "pink", pan, durationSeconds: 2.5 }, volume);
  };

  const playStep = (hz: number) => {
    setActiveStep(hz);
    audio.play({ kind: "sine", frequency: hz, durationSeconds: 1.6 }, volume);
  };

  const highestHeard = RANGE_STEPS.filter((hz) => rangeHeard[hz] === "yes").pop();
  const verdict = channelVerdict(sides);

  return (
    <div className="space-y-4">
      <Notice tone="warn" title="Start quiet">
        Turn your system volume down before the first test and raise it from there. Sine
        tones and noise carry far more energy than music at the same setting, and a
        sustained high-frequency tone at volume is unpleasant at best.
      </Notice>

      {audio.error && (
        <Notice tone="bad" title="Audio unavailable">
          {audio.error}
        </Notice>
      )}

      <Panel
        title="Output"
        subtitle="The meter proves the page is producing sound, whether or not you hear it"
        action={
          <Button variant={audio.playing ? "danger" : "ghost"} size="sm" onClick={audio.stop} disabled={!audio.playing}>
            Stop
          </Button>
        }
      >
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
          <div className="space-y-3">
            <ChannelMeter label="Left" value={audio.levels.left} />
            <ChannelMeter label="Right" value={audio.levels.right} />
            <p className="text-xs leading-relaxed text-faint">
              If these bars move and you still hear nothing, the fault is downstream of
              the browser — the wrong output device, a muted mixer channel, or the
              speakers themselves. If they do not move, nothing is being generated.
            </p>
          </div>
          <div className="space-y-3">
            <Slider
              label="Volume"
              value={volume}
              min={0}
              max={0.6}
              step={0.01}
              format={(v) => `${Math.round((v / 0.6) * 100)}%`}
              onChange={changeVolume}
            />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Stat label="Status" value={audio.playing ? "Playing" : "Silent"} tone={audio.playing ? "good" : "default"} />
              {audio.sampleRate && <Stat label="Sample rate" value={`${(audio.sampleRate / 1000).toFixed(1)} kHz`} />}
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Channel check" subtitle="Which side is actually playing">
        <div className="grid gap-2 sm:grid-cols-3">
          <Button onClick={() => playChannel(-1)}>Left only</Button>
          <Button onClick={() => playChannel(0)}>Both</Button>
          <Button onClick={() => playChannel(1)}>Right only</Button>
        </div>

        <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          <SideAnswer
            side="left"
            label="Did the left test come from your left?"
            value={sides.left}
            onChange={(v) => setSides((s) => ({ ...s, left: v }))}
          />
          <SideAnswer
            side="right"
            label="Did the right test come from your right?"
            value={sides.right}
            onChange={(v) => setSides((s) => ({ ...s, right: v }))}
          />
        </div>

        {verdict && (
          <p className={`mt-3 text-[13px] font-medium ${verdict.tone}`}>{verdict.text}</p>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Tone generator" subtitle="Hold a single frequency or waveform">
          <div className="flex flex-wrap gap-1.5">
            {WAVEFORMS.map((option) => (
              <button
                key={option.id}
                type="button"
                title={option.hint}
                onClick={() => {
                  setWaveform(option.id);
                  if (audio.playing) {
                    audio.play({ kind: option.id, frequency, pan: 0 }, volume);
                  }
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  waveform === option.id
                    ? "bg-surface-3 text-text ring-1 ring-border-strong"
                    : "bg-surface-2 text-muted hover:text-text"
                }`}
              >
                {option.name}
              </button>
            ))}
          </div>

          <div className="mt-4">
            <Slider
              label="Frequency"
              value={frequency}
              min={20}
              max={20000}
              step={1}
              format={(v) => `${v >= 1000 ? `${(v / 1000).toFixed(2)} kHz` : `${v} Hz`}`}
              onChange={changeFrequency}
              disabled={waveform === "white" || waveform === "pink"}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[50, 100, 440, 1000, 4000, 10000, 15000].map((hz) => (
                <button
                  key={hz}
                  type="button"
                  onClick={() => changeFrequency(hz)}
                  disabled={waveform === "white" || waveform === "pink"}
                  className="rounded-md bg-surface-2 px-2 py-1 text-[11px] text-muted transition hover:text-text disabled:opacity-40"
                >
                  {hz >= 1000 ? `${hz / 1000}k` : hz}
                </button>
              ))}
            </div>
          </div>

          <Button
            variant="primary"
            className="mt-4"
            onClick={() => audio.play({ kind: waveform, frequency, pan: 0 }, volume)}
          >
            Play {WAVEFORMS.find((w) => w.id === waveform)?.name.toLowerCase()}
          </Button>

          <p className="mt-3 text-xs leading-relaxed text-faint">
            A driver that buzzes or rattles at one frequency but not its neighbours has a
            mechanical fault. Sawtooth and square are the most demanding.
          </p>
        </Panel>

        <Panel title="Frequency sweep" subtitle="20 Hz to 20 kHz, logarithmic">
          <div className="grid h-24 place-items-center rounded-lg bg-surface-2">
            <div className="text-center">
              <div className="readout text-3xl font-semibold text-accent">
                {audio.sweepHz
                  ? audio.sweepHz >= 1000
                    ? `${(audio.sweepHz / 1000).toFixed(2)} kHz`
                    : `${audio.sweepHz.toFixed(0)} Hz`
                  : "--"}
              </div>
              <div className="label mt-1">Current frequency</div>
            </div>
          </div>

          <div className="mt-4">
            <Slider
              label="Sweep duration"
              value={sweepSeconds}
              min={4}
              max={30}
              step={1}
              format={(v) => `${v} s`}
              onChange={setSweepSeconds}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() =>
                audio.play({ kind: "sine", frequency: 20, sweepTo: 20000, sweepSeconds }, volume)
              }
            >
              Sweep up
            </Button>
            <Button
              onClick={() =>
                audio.play({ kind: "sine", frequency: 20000, sweepTo: 20, sweepSeconds }, volume)
              }
            >
              Sweep down
            </Button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-faint">
            Listen for the sound dropping out, or for a buzz that appears and passes. Note
            the frequency on screen when it happens — that is where the fault is. Small
            speakers genuinely produce nothing below about 100 Hz, which is not a fault.
          </p>
        </Panel>
      </div>

      <Panel
        title="Range check"
        subtitle="Step through frequencies and mark what you can hear"
        action={
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setRangeHeard({});
              setActiveStep(null);
            }}
          >
            Reset
          </Button>
        }
      >
        <div className="flex flex-wrap gap-1.5">
          {RANGE_STEPS.map((hz) => {
            const state = rangeHeard[hz];
            return (
              <div
                key={hz}
                className={`overflow-hidden rounded-lg ring-1 transition ${
                  activeStep === hz
                    ? "border-accent"
                    : state === "yes"
                      ? "border-good/50"
                      : state === "no"
                        ? "border-bad/50"
                        : "border-border"
                }`}
              >
                <button
                  type="button"
                  onClick={() => playStep(hz)}
                  className={`block w-full px-3 py-1.5 text-xs font-medium transition ${
                    state === "yes"
                      ? "bg-good/12 text-good"
                      : state === "no"
                        ? "bg-bad/12 text-bad"
                        : "bg-surface-2 text-muted hover:text-text"
                  }`}
                >
                  {hz >= 1000 ? `${hz / 1000} kHz` : `${hz} Hz`}
                </button>
                <div className="flex border-t border-border">
                  <button
                    type="button"
                    onClick={() => setRangeHeard((r) => ({ ...r, [hz]: "yes" }))}
                    className="flex-1 border-r border-border bg-surface px-2 py-1 text-[10px] uppercase tracking-[0.08em] text-faint transition hover:bg-good/10 hover:text-good"
                  >
                    Heard
                  </button>
                  <button
                    type="button"
                    onClick={() => setRangeHeard((r) => ({ ...r, [hz]: "no" }))}
                    className="flex-1 bg-surface px-2 py-1 text-[10px] uppercase tracking-[0.08em] text-faint transition hover:bg-bad/10 hover:text-bad"
                  >
                    Silent
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-xs leading-relaxed text-faint">
          {highestHeard
            ? `Highest frequency marked as heard: ${highestHeard >= 1000 ? `${highestHeard / 1000} kHz` : `${highestHeard} Hz`}. This measures the speakers and your ears together — adult hearing usually rolls off between 14 and 17 kHz, so a silent 18 kHz step is normal and says nothing about the hardware.`
            : "Tap a frequency to play it for a second and a half, then mark whether you heard it."}
        </p>
      </Panel>
    </div>
  );
}

function ChannelMeter({ label, value }: { label: string; value: number }) {
  const active = value > 0.005;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span className={`readout text-xs ${active ? "text-good" : "text-faint"}`}>
          {active ? `${(20 * Math.log10(value)).toFixed(1)} dBFS` : "silent"}
        </span>
      </div>
      <Meter value={value} tone={active ? "good" : "default"} height="h-2.5" />
    </div>
  );
}

function SideAnswer({
  side,
  label,
  value,
  onChange,
}: {
  side: "left" | "right";
  label: string;
  value: Heard | undefined;
  onChange: (value: Heard) => void;
}) {
  return (
    <div className="rounded-lg bg-surface-2 p-3">
      <p className="text-xs text-muted">{label}</p>
      <div className="mt-2 flex gap-1.5">
        <Button
          size="sm"
          variant={value === "yes" ? "primary" : "secondary"}
          onClick={() => onChange("yes")}
        >
          Yes
        </Button>
        <Button
          size="sm"
          variant={value === "no" ? "danger" : "secondary"}
          onClick={() => onChange("no")}
        >
          No
        </Button>
      </div>
      <p className="mt-2 text-[11px] text-faint">
        {side === "left" ? "Left channel" : "Right channel"}
      </p>
    </div>
  );
}

function channelVerdict(sides: SideResult): { text: string; tone: string } | null {
  const { left, right } = sides;
  if (!left || !right) return null;
  if (left === "yes" && right === "yes") {
    return { text: "Both channels play on the correct side.", tone: "text-good" };
  }
  if (left === "no" && right === "no") {
    return {
      text: "Both came from the wrong side — your channels are swapped. Check the cable or the balance setting rather than the speakers.",
      tone: "text-warn",
    };
  }
  return {
    text: "Only one side answered correctly. Play that channel on its own again: if you hear nothing at all, that driver or its cable has failed.",
    tone: "text-bad",
  };
}
