# HardwareTester

Browser hardware diagnostics. Plug something in and test it: controllers, graphics
adapters, microphones, keyboards and mice. Everything runs client-side — no upload,
no install, no account.

## Testers

| Route | What it does |
| --- | --- |
| `/gamepad` | Four controller slots, live button and axis readouts, a layout diagram that lights up, per-stick circularity and drift analysis, analog trigger travel, and dual-rumble / trigger-rumble tests. Recognises PlayStation, Xbox, Nintendo, 8BitDo, Logitech and other pads by USB vendor and product id. |
| `/gpu` | Identifies the real adapter behind WebGL and WebGPU, lists limits and extensions, measures display refresh rate, and runs a scalable fragment-shader load with a frame-time plot, average FPS and 1% lows. |
| `/display` | Full-screen patterns for the panel itself: nine solid colours for dead and stuck pixels, pure black for backlight bleed and IPS glow, per-channel gradients for banding, near-black and near-white steps for crushed detail, compositor-driven moving bars for ghosting and overdrive overshoot, and one-pixel patterns for scaling and sharpness. |
| `/speakers` | Left and right channel isolation with pink noise, a 20 Hz to 20 kHz logarithmic sweep with a live frequency readout, a tone generator with four waveforms plus white and pink noise, a stepped range check, and a per-channel output meter that proves signal is leaving the page. |
| `/mic` | Live waveform, frequency spectrum and dBFS level meter with peak hold and clipping detection. Device switching, echo-cancellation / noise-suppression / auto-gain toggles, and a six-second local recording to play back. |
| `/keyboard` | Full-size board that lights up per key and keeps a tested/untested tally, switchable between QWERTY (US ANSI, 104 keys) and AZERTY (French ISO, 105 keys), n-key rollover measurement, raw `code` / `key` / `keyCode` event log, and detection of keys outside the drawn layout. |
| `/mouse` | Five-button map, scroll-wheel deltas, a movement trail, true report rate measured from coalesced pointer samples, and switch-chatter detection for the double-click fault. |

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. `npm run build` produces a fully static export —
every route prerenders, because all measurement happens in the browser.

## Notes on the measurements

- **Gamepads stay invisible** until the page has seen input from one. That is a
  browser rule, not a bug; press any button and the pad appears.
- **Stick circularity** bins the outer travel by angle and reports the spread
  between the shortest and longest reach. A partial sweep cannot prove roundness,
  so coverage scales the score.
- **GPU frame rate is capped by vsync.** A healthy adapter sits pinned at the
  refresh rate until the shader load outgrows it — raise the iterations until the
  average drops, and that is where the GPU rather than vsync is deciding.
- **Mouse report rate** comes from `getCoalescedEvents()`, so it can read the full
  1000 Hz of a gaming mouse instead of the 60 Hz the page repaints at.
- **Keyboard layout switching changes legends, not codes.** `KeyboardEvent.code`
  always names the physical switch, so the key marked Z on AZERTY still reports
  `KeyW`. The ISO board is a different shape, though: tall Enter, shortened left
  Shift, and an `IntlBackslash` key beside it that ANSI has no position for.
- **The speaker output meter reads the graph, not the speakers.** If the bars move
  and you hear nothing, the fault is downstream of the browser: wrong output
  device, muted mixer channel, or the speakers themselves.
- **Click chatter** is a press under 15 ms or two presses inside 60 ms — the fault
  behind a mouse that double-clicks on its own.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4. No runtime
dependencies beyond the framework; every tester is built on a plain browser API
(Gamepad, WebGL/WebGPU, Web Audio, Pointer Events).
