export type KeyDef = {
  /** KeyboardEvent.code, which is layout-independent and identifies the switch. */
  code: string;
  label: string;
  /** Second line, for keys whose shifted symbol is worth showing. */
  sub?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
};

/**
 * A full-size ANSI board in key units: 23.25 wide, 6.5 tall. Positions are
 * absolute rather than flowed, because the nav cluster and numpad do not share
 * row boundaries with the alphanumeric block.
 */
export const BOARD_WIDTH = 23.25;
export const BOARD_HEIGHT = 6.5;

const row = (y: number, startX: number, keys: Array<[string, string, string?] | [string, string, string | undefined, number]>): KeyDef[] => {
  let x = startX;
  return keys.map((k) => {
    const [code, label, sub, w = 1] = k as [string, string, string | undefined, number];
    const def: KeyDef = { code, label, sub, x, y, w };
    x += w;
    return def;
  });
};

export const KEYS: KeyDef[] = [
  // Function row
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

  // Number row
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
  ...row(1.5, 15.5, [
    ["Insert", "Ins"],
    ["Home", "Home"],
    ["PageUp", "PgUp"],
  ]),
  ...row(1.5, 19.25, [
    ["NumLock", "Num"],
    ["NumpadDivide", "/"],
    ["NumpadMultiply", "*"],
    ["NumpadSubtract", "-"],
  ]),

  // Top letter row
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
  ...row(2.5, 15.5, [
    ["Delete", "Del"],
    ["End", "End"],
    ["PageDown", "PgDn"],
  ]),
  ...row(2.5, 19.25, [
    ["Numpad7", "7"],
    ["Numpad8", "8"],
    ["Numpad9", "9"],
  ]),
  { code: "NumpadAdd", label: "+", x: 22.25, y: 2.5, h: 2 },

  // Home row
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
  ...row(3.5, 19.25, [
    ["Numpad4", "4"],
    ["Numpad5", "5"],
    ["Numpad6", "6"],
  ]),

  // Bottom letter row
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
  { code: "ArrowUp", label: "↑", x: 16.5, y: 4.5 },
  ...row(4.5, 19.25, [
    ["Numpad1", "1"],
    ["Numpad2", "2"],
    ["Numpad3", "3"],
  ]),
  { code: "NumpadEnter", label: "Enter", x: 22.25, y: 4.5, h: 2 },

  // Modifier row
  ...row(5.5, 0, [
    ["ControlLeft", "Ctrl", undefined, 1.25],
    ["MetaLeft", "Win", undefined, 1.25],
    ["AltLeft", "Alt", undefined, 1.25],
    ["Space", "Space", undefined, 6.25],
    ["AltRight", "Alt", undefined, 1.25],
    ["MetaRight", "Win", undefined, 1.25],
    ["ContextMenu", "Menu", undefined, 1.25],
    ["ControlRight", "Ctrl", undefined, 1.25],
  ]),
  ...row(5.5, 15.5, [
    ["ArrowLeft", "←"],
    ["ArrowDown", "↓"],
    ["ArrowRight", "→"],
  ]),
  { code: "Numpad0", label: "0", x: 19.25, y: 5.5, w: 2 },
  { code: "NumpadDecimal", label: ".", x: 21.25, y: 5.5 },
];

/** Codes the board draws, for reporting which keys are still untested. */
export const BOARD_CODES = new Set(KEYS.map((k) => k.code));

/** Human name for a code the board does not draw (extra or international keys). */
export function describeCode(code: string): string {
  if (!code) return "(no code)";
  return code
    .replace(/^Key/, "")
    .replace(/^Digit/, "")
    .replace(/^Numpad/, "Numpad ")
    .replace(/([a-z])([A-Z])/g, "$1 $2");
}
