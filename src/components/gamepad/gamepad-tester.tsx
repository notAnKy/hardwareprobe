"use client";

import { useState } from "react";
import { useGamepads } from "@/hooks/use-gamepads";
import { Notice } from "@/components/ui";
import { PadDetail } from "./pad-detail";

export function GamepadTester() {
  const { pads, connectedCount, supported, getLivePad } = useGamepads();
  const [preferred, setPreferred] = useState(0);

  // Derived rather than stored: the chosen slot holds while it has a pad, and
  // otherwise falls through to the first one that appears, so plugging a
  // controller in just works without an effect chasing the state.
  const firstConnected = pads.findIndex((p) => p !== null);
  const selected = pads[preferred] ? preferred : firstConnected >= 0 ? firstConnected : preferred;
  const active = pads[selected] ?? null;

  if (!supported) {
    return (
      <Notice tone="bad" title="This browser has no Gamepad API">
        Chrome, Edge, Firefox and Safari all support it. If you are in a private or
        embedded browser view, try opening this page in a normal window.
      </Notice>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
        {pads.map((pad, i) => {
          const isActive = i === selected;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setPreferred(i)}
              disabled={!pad}
              aria-current={isActive ? "true" : undefined}
              className={`rounded-xl border px-3.5 py-3 text-left transition ${
                isActive && pad
                  ? "border-accent/50 bg-accent/10"
                  : pad
                    ? "border-border bg-surface hover:border-border-strong hover:bg-surface-2"
                    : "cursor-default border-dashed border-border bg-transparent"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    pad ? "bg-good" : "bg-border-strong"
                  }`}
                />
                <span className="text-[11px] font-semibold text-faint">SLOT {i + 1}</span>
              </div>
              <div
                className={`mt-1 truncate text-[13px] font-medium ${
                  pad ? "text-text" : "text-faint"
                }`}
              >
                {pad ? pad.info.friendlyName : "None detected"}
              </div>
              {pad && (
                <div className="mt-0.5 truncate text-[11px] text-faint">
                  {pad.buttons.length} buttons · {pad.axes.length} axes
                </div>
              )}
            </button>
          );
        })}
      </div>

      {connectedCount === 0 ? (
        <WaitingForPad />
      ) : active ? (
        <PadDetail pad={active} getLivePad={getLivePad} />
      ) : null}
    </div>
  );
}

function WaitingForPad() {
  return (
    <div className="panel flex flex-col items-center gap-5 px-6 py-16 text-center">
      <span className="relative grid h-16 w-16 place-items-center rounded-2xl bg-surface-2 text-accent ring-1 ring-border">
        <span className="absolute inset-0 animate-ping rounded-2xl bg-accent/10" />
        <svg viewBox="0 0 24 24" className="relative h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6.5 8h11a4 4 0 0 1 3.9 3l1 5.4a2.4 2.4 0 0 1-4.3 1.9L16 15.5H8l-2.1 2.8A2.4 2.4 0 0 1 1.6 16.4l1-5.4A4 4 0 0 1 6.5 8Z" />
          <path d="M6.2 11v2.4M5 12.2h2.4M15.6 11.4h.01M18 13h.01" />
        </svg>
      </span>
      <div className="max-w-md space-y-2">
        <h2 className="text-lg font-semibold tracking-tight">Press any button on your controller</h2>
        <p className="text-[13px] leading-relaxed text-muted">
          Browsers hide gamepads until the page has seen input from one, so a connected
          pad stays invisible until you press something. Wired or Bluetooth both work.
        </p>
      </div>
      <ul className="grid gap-2 text-left text-xs text-faint sm:grid-cols-3">
        <li className="rounded-lg bg-surface-2 px-3 py-2">
          <strong className="font-semibold text-muted">PlayStation</strong>
          <br />Hold PS + Share to pair
        </li>
        <li className="rounded-lg bg-surface-2 px-3 py-2">
          <strong className="font-semibold text-muted">Xbox</strong>
          <br />Hold the pair button on top
        </li>
        <li className="rounded-lg bg-surface-2 px-3 py-2">
          <strong className="font-semibold text-muted">Switch Pro</strong>
          <br />Hold the sync button by USB-C
        </li>
      </ul>
    </div>
  );
}
