export type KeyDef = {
  /** KeyboardEvent.code, which is layout-independent and identifies the switch. */
  code: string;
  label: string;
  /** Second line, for the character the key produces with Shift. */
  sub?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
};

export type LayoutId = "qwerty" | "azerty";

export const LAYOUTS: { id: LayoutId; name: string; hint: string }[] = [
  { id: "qwerty", name: "QWERTY", hint: "US ANSI, 104 keys" },
  { id: "azerty", name: "AZERTY", hint: "French ISO, 105 keys" },
];

/**
 * A full-size board in key units. Positions are absolute rather than flowed,
 * because the nav cluster and numpad do not share row boundaries with the
 * alphanumeric block.
 */
export const BOARD_WIDTH = 23.25;
export const BOARD_HEIGHT = 6.5;

type Spec = [code: string, label: string, sub?: string, w?: number];

/** Lays a run of keys out left to right from `startX`, accumulating widths. */
function row(y: number, startX: number, keys: Spec[]): KeyDef[] {
  let x = startX;
  return keys.map(([code, label, sub, w = 1]) => {
    const def: KeyDef = { code, label, sub, x, y, w };
    x += w;
    return def;
  });
}

/** Function row, nav cluster and numpad are identical on both layouts. */
function commonKeys(): KeyDef[] {
  return [
    { code: "Escape", label: "Esc", x: 0, y: 0 },
    ...row(0, 2, [
      ["F1", "F1"],
      ["F2", "F2"],
      ["F3", "F3"],
      ["F4", "F4"],
    ]),
    ...row(0, 6.5, [
      ["F5", "F5"],
      ["F6", "F6"],
      ["F7", "F7"],
      ["F8", "F8"],
    ]),
    ...row(0, 11, [
      ["F9", "F9"],
      ["F10", "F10"],
      ["F11", "F11"],
      ["F12", "F12"],
    ]),
    ...row(0, 15.5, [
      ["PrintScreen", "PrtSc"],
      ["ScrollLock", "ScrLk"],
      ["Pause", "Pause"],
    ]),

    ...row(1.5, 15.5, [
      ["Insert", "Ins"],
      ["Home", "Home"],
      ["PageUp", "PgUp"],
    ]),
    ...row(2.5, 15.5, [
      ["Delete", "Del"],
      ["End", "End"],
      ["PageDown", "PgDn"],
    ]),
    { code: "ArrowUp", label: "↑", x: 16.5, y: 4.5 },
    ...row(5.5, 15.5, [
      ["ArrowLeft", "←"],
      ["ArrowDown", "↓"],
      ["ArrowRight", "→"],
    ]),

    ...row(1.5, 19.25, [
      ["NumLock", "Num"],
      ["NumpadDivide", "/"],
      ["NumpadMultiply", "*"],
      ["NumpadSubtract", "-"],
    ]),
    ...row(2.5, 19.25, [
      ["Numpad7", "7"],
      ["Numpad8", "8"],
      ["Numpad9", "9"],
    ]),
    { code: "NumpadAdd", label: "+", x: 22.25, y: 2.5, h: 2 },
    ...row(3.5, 19.25, [
      ["Numpad4", "4"],
      ["Numpad5", "5"],
      ["Numpad6", "6"],
    ]),
    ...row(4.5, 19.25, [
      ["Numpad1", "1"],
      ["Numpad2", "2"],
      ["Numpad3", "3"],
    ]),
    { code: "NumpadEnter", label: "Enter", x: 22.25, y: 4.5, h: 2 },
    { code: "Numpad0", label: "0", x: 19.25, y: 5.5, w: 2 },
    { code: "NumpadDecimal", label: ".", x: 21.25, y: 5.5 },
  ];
}

/** The modifier row differs only in what the right Alt key is called. */
function modifierRow(altRight: string): KeyDef[] {
  return row(5.5, 0, [
    ["ControlLeft", "Ctrl", undefined, 1.25],
    ["MetaLeft", "Win", undefined, 1.25],
    ["AltLeft", "Alt", undefined, 1.25],
    ["Space", "Space", undefined, 6.25],
    ["AltRight", altRight, undefined, 1.25],
    ["MetaRight", "Win", undefined, 1.25],
    ["ContextMenu", "Menu", undefined, 1.25],
    ["ControlRight", "Ctrl", undefined, 1.25],
  ]);
}

/** US ANSI: wide flat Enter, long left Shift, backslash above it. */
function qwertyKeys(): KeyDef[] {
  return [
    ...commonKeys(),
    ...row(1.5, 0, [
      ["Backquote", "`", "~"],
      ["Digit1", "1", "!"],
      ["Digit2", "2", "@"],
      ["Digit3", "3", "#"],
      ["Digit4", "4", "$"],
      ["Digit5", "5", "%"],
      ["Digit6", "6", "^"],
      ["Digit7", "7", "&"],
      ["Digit8", "8", "*"],
      ["Digit9", "9", "("],
      ["Digit0", "0", ")"],
      ["Minus", "-", "_"],
      ["Equal", "=", "+"],
      ["Backspace", "Backspace", undefined, 2],
    ]),
    ...row(2.5, 0, [
      ["Tab", "Tab", undefined, 1.5],
      ["KeyQ", "Q"],
      ["KeyW", "W"],
      ["KeyE", "E"],
      ["KeyR", "R"],
      ["KeyT", "T"],
      ["KeyY", "Y"],
      ["KeyU", "U"],
      ["KeyI", "I"],
      ["KeyO", "O"],
      ["KeyP", "P"],
      ["BracketLeft", "[", "{"],
      ["BracketRight", "]", "}"],
      ["Backslash", "\\", "|", 1.5],
    ]),
    ...row(3.5, 0, [
      ["CapsLock", "Caps", undefined, 1.75],
      ["KeyA", "A"],
      ["KeyS", "S"],
      ["KeyD", "D"],
      ["KeyF", "F"],
      ["KeyG", "G"],
      ["KeyH", "H"],
      ["KeyJ", "J"],
      ["KeyK", "K"],
      ["KeyL", "L"],
      ["Semicolon", ";", ":"],
      ["Quote", "'", '"'],
      ["Enter", "Enter", undefined, 2.25],
    ]),
    ...row(4.5, 0, [
      ["ShiftLeft", "Shift", undefined, 2.25],
      ["KeyZ", "Z"],
      ["KeyX", "X"],
      ["KeyC", "C"],
      ["KeyV", "V"],
      ["KeyB", "B"],
      ["KeyN", "N"],
      ["KeyM", "M"],
      ["Comma", ",", "<"],
      ["Period", ".", ">"],
      ["Slash", "/", "?"],
      ["ShiftRight", "Shift", undefined, 2.75],
    ]),
    ...modifierRow("Alt"),
  ];
}

/**
 * French AZERTY on an ISO body. The codes are unchanged - `code` always names
 * the physical switch, so the Z key still reports KeyW - but the legends, the
 * tall Enter, the shortened left Shift and the extra IntlBackslash key beside it
 * are all different, and a QWERTY drawing would leave a real key unmarked.
 *
 * The Enter is drawn as one tall key rather than the true L: the overhang is a
 * quarter of a unit and the notch would cost more than it explains.
 */
function azertyKeys(): KeyDef[] {
  return [
    ...commonKeys(),
    ...row(1.5, 0, [
      ["Backquote", "²"],
      ["Digit1", "&", "1"],
      ["Digit2", "é", "2"],
      ["Digit3", '"', "3"],
      ["Digit4", "'", "4"],
      ["Digit5", "(", "5"],
      ["Digit6", "-", "6"],
      ["Digit7", "è", "7"],
      ["Digit8", "_", "8"],
      ["Digit9", "ç", "9"],
      ["Digit0", "à", "0"],
      ["Minus", ")", "°"],
      ["Equal", "=", "+"],
      ["Backspace", "Backspace", undefined, 2],
    ]),
    ...row(2.5, 0, [
      ["Tab", "Tab", undefined, 1.5],
      ["KeyQ", "A"],
      ["KeyW", "Z"],
      ["KeyE", "E"],
      ["KeyR", "R"],
      ["KeyT", "T"],
      ["KeyY", "Y"],
      ["KeyU", "U"],
      ["KeyI", "I"],
      ["KeyO", "O"],
      ["KeyP", "P"],
      ["BracketLeft", "^", "¨"],
      ["BracketRight", "$", "£", 1.25],
    ]),
    // The ISO Enter fills the right edge of both letter rows.
    { code: "Enter", label: "Enter", x: 13.75, y: 2.5, w: 1.25, h: 2 },
    ...row(3.5, 0, [
      ["CapsLock", "Caps", undefined, 1.75],
      ["KeyA", "Q"],
      ["KeyS", "S"],
      ["KeyD", "D"],
      ["KeyF", "F"],
      ["KeyG", "G"],
      ["KeyH", "H"],
      ["KeyJ", "J"],
      ["KeyK", "K"],
      ["KeyL", "L"],
      ["Semicolon", "M"],
      ["Quote", "ù", "%"],
      ["Backslash", "*", "µ"],
    ]),
    ...row(4.5, 0, [
      ["ShiftLeft", "Shift", undefined, 1.25],
      ["IntlBackslash", "<", ">"],
      ["KeyZ", "W"],
      ["KeyX", "X"],
      ["KeyC", "C"],
      ["KeyV", "V"],
      ["KeyB", "B"],
      ["KeyN", "N"],
      ["KeyM", ",", "?"],
      ["Comma", ";", "."],
      ["Period", ":", "/"],
      ["Slash", "!", "§"],
      ["ShiftRight", "Shift", undefined, 2.75],
    ]),
    ...modifierRow("AltGr"),
  ];
}

const BOARDS: Record<LayoutId, KeyDef[]> = {
  qwerty: qwertyKeys(),
  azerty: azertyKeys(),
};

export function boardFor(layout: LayoutId): KeyDef[] {
  return BOARDS[layout];
}

/** Codes a board draws, for reporting which keys are still untested. */
export function codesFor(layout: LayoutId): Set<string> {
  return new Set(BOARDS[layout].map((k) => k.code));
}

/** Human name for a code the board does not draw (extra or international keys). */
export function describeCode(code: string): string {
  if (!code) return "(no code)";
  return code
    .replace(/^Key/, "")
    .replace(/^Digit/, "")
    .replace(/^Numpad/, "Numpad ")
    .replace(/([a-z])([A-Z])/g, "$1 $2");
}
