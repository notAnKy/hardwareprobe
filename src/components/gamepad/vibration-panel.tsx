"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Notice, Slider } from "@/components/ui";

/**
 * The haptics half of the Gamepad API is still an extension, so its shape is
 * declared here rather than trusted from lib.dom.
 */
type Actuator = {
  type?: string;
  effects?: string[];
  playEffect?: (type: string, params: Record<string, number>) => Promise<string>;
  reset?: () => Promise<string>;
  pulse?: (value: number, duration: number) => Promise<boolean>;
};

function actuatorOf(pad: Gamepad | null): Actuator | null {
  if (!pad) return null;
  const direct = (pad as Gamepad & { vibrationActuator?: Actuator }).vibrationActuator;
  if (direct) return direct;
  // Firefox exposes an array instead of a single actuator.
  const list = (pad as Gamepad & { hapticActuators?: Actuator[] }).hapticActuators;
  return list?.[0] ?? null;
}

export function VibrationPanel({
  getLivePad,
  padIndex,
  supported,
}: {
  getLivePad: (index: number) => Gamepad | null;
  padIndex: number;
  supported: boolean;
}) {
  const [strong, setStrong] = useState(0.6);
  const [weak, setWeak] = useState(0.35);
  const [duration, setDuration] = useState(600);
  const [leftTrigger, setLeftTrigger] = useState(0);
  const [rightTrigger, setRightTrigger] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const stopTimer = useRef<number | null>(null);

  const effects = actuatorOf(getLivePad(padIndex))?.effects ?? [];
  const hasTriggerRumble = effects.includes("trigger-rumble");

  useEffect(
    () => () => {
      if (stopTimer.current) window.clearTimeout(stopTimer.current);
    },
    [],
  );

  const stop = useCallback(() => {
    if (stopTimer.current) {
      window.clearTimeout(stopTimer.current);
      stopTimer.current = null;
    }
    const actuator = actuatorOf(getLivePad(padIndex));
    if (!actuator) return;
    if (actuator.reset) void actuator.reset().catch(() => {});
    else if (actuator.playEffect)
      void actuator
        .playEffect("dual-rumble", {
          duration: 0,
          strongMagnitude: 0,
          weakMagnitude: 0,
        })
        .catch(() => {});
    setBusy(false);
    setStatus(null);
  }, [getLivePad, padIndex]);

  const play = useCallback(
    async (type: "dual-rumble" | "trigger-rumble") => {
      const actuator = actuatorOf(getLivePad(padIndex));
      if (!actuator) {
        setStatus("No vibration actuator on this controller.");
        return;
      }

      setBusy(true);
      setStatus(null);
      try {
        if (actuator.playEffect) {
          const params: Record<string, number> =
            type === "trigger-rumble"
              ? {
                  duration,
                  startDelay: 0,
                  strongMagnitude: strong,
                  weakMagnitude: weak,
                  leftTrigger,
                  rightTrigger,
                }
              : { duration, startDelay: 0, strongMagnitude: strong, weakMagnitude: weak };
          const result = await actuator.playEffect(type, params);
          if (result === "preempted") setStatus("Effect was preempted by another one.");
        } else if (actuator.pulse) {
          await actuator.pulse(Math.max(strong, weak), duration);
        } else {
          setStatus("This controller exposes no playable haptic effect.");
        }
      } catch (err) {
        setStatus(err instanceof Error ? err.message : "Vibration request failed.");
      }
      stopTimer.current = window.setTimeout(() => setBusy(false), duration);
    },
    [duration, getLivePad, leftTrigger, padIndex, rightTrigger, strong, weak],
  );

  if (!supported) {
    return (
      <Notice tone="warn" title="No vibration support">
        This controller reports no vibration actuator. Bluetooth pads often lose rumble
        that works over USB, and some browsers expose it only on the standard mapping.
      </Notice>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-3">
        <Slider label="Strong magnitude (low-frequency)" value={strong} min={0} max={1} onChange={setStrong} />
        <Slider label="Weak magnitude (high-frequency)" value={weak} min={0} max={1} onChange={setWeak} />
        <Slider
          label="Duration"
          value={duration}
          min={100}
          max={5000}
          step={50}
          format={(v) => `${v} ms`}
          onChange={setDuration}
        />
      </div>

      <div className="flex flex-col gap-3">
        {hasTriggerRumble && (
          <>
            <Slider label="Left trigger motor" value={leftTrigger} min={0} max={1} onChange={setLeftTrigger} />
            <Slider label="Right trigger motor" value={rightTrigger} min={0} max={1} onChange={setRightTrigger} />
          </>
        )}

        <div className="mt-auto flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => void play("dual-rumble")} disabled={busy}>
            {busy ? "Rumbling…" : "Test rumble"}
          </Button>
          {hasTriggerRumble && (
            <Button onClick={() => void play("trigger-rumble")} disabled={busy}>
              Trigger rumble
            </Button>
          )}
          <Button variant="ghost" onClick={stop}>
            Stop
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["Light", 0.15, 0.3],
              ["Medium", 0.5, 0.5],
              ["Heavy", 1, 1],
              ["Left only", 1, 0],
              ["Right only", 0, 1],
            ] as const
          ).map(([name, s, w]) => (
            <Button
              key={name}
              size="sm"
              variant="ghost"
              onClick={() => {
                setStrong(s);
                setWeak(w);
              }}
            >
              {name}
            </Button>
          ))}
        </div>

        {status && <p className="text-xs text-warn">{status}</p>}
        <p className="text-xs text-faint">
          Strong drives the heavier left motor, weak the lighter right one. Testing each
          alone is how you tell which motor has failed.
        </p>
      </div>
    </div>
  );
}
