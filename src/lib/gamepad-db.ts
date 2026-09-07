/** Brand of a controller, which decides face-button lettering and the diagram. */
export type PadBrand = "playstation" | "xbox" | "nintendo" | "generic";

type KnownVendor = {
  brand: PadBrand;
  fallback: string;
  products: Record<string, string>;
};

/** vendorId -> productId -> friendly name. Lowercase hex, no 0x prefix. */
const KNOWN: Record<string, KnownVendor> = {
  "054c": {
    brand: "playstation",
    fallback: "PlayStation Controller",
    products: {
      "0268": "PlayStation 3 DualShock 3",
      "05c4": "PlayStation 4 DualShock 4 (1st gen)",
      "09cc": "PlayStation 4 DualShock 4 (2nd gen)",
      "0ba0": "DualShock 4 USB Wireless Adaptor",
      "0ce6": "PlayStation 5 DualSense",
      "0df2": "PlayStation 5 DualSense Edge",
      "0e5f": "PlayStation Access Controller",
    },
  },
  "045e": {
    brand: "xbox",
    fallback: "Xbox Controller",
    products: {
      "028e": "Xbox 360 Controller",
      "028f": "Xbox 360 Wireless Controller",
      "02d1": "Xbox One Controller",
      "02dd": "Xbox One Controller (2015 firmware)",
      "02e0": "Xbox One S Controller (Bluetooth)",
      "02ea": "Xbox One S Controller",
      "02fd": "Xbox One S Controller (Bluetooth)",
      "0b00": "Xbox Elite Series 2",
      "0b12": "Xbox Series X and S Controller",
      "0b13": "Xbox Series X and S Controller (Bluetooth)",
      "0b20": "Xbox Elite Series 2 (Bluetooth)",
      "0b21": "Xbox Adaptive Controller",
    },
  },
  "057e": {
    brand: "nintendo",
    fallback: "Nintendo Controller",
    products: {
      "2006": "Joy-Con (L)",
      "2007": "Joy-Con (R)",
      "2009": "Switch Pro Controller",
      "200e": "Joy-Con Charging Grip",
      "2017": "SNES Controller",
      "2019": "Switch 2 Pro Controller",
    },
  },
  "28de": {
    brand: "generic",
    fallback: "Valve Controller",
    products: {
      "1102": "Steam Controller",
      "1205": "Steam Deck Controls",
      "11ff": "Steam Virtual Gamepad",
    },
  },
  "0f0d": {
    brand: "generic",
    fallback: "HORI Controller",
    products: { "00c1": "HORIPAD for Switch", "0092": "HORIPAD Ultimate" },
  },
  "2dc8": {
    brand: "generic",
    fallback: "8BitDo Controller",
    products: {
      "3106": "8BitDo Ultimate",
      "6001": "8BitDo SN30 Pro",
      "9015": "8BitDo Ultimate 2C",
    },
  },
  "046d": {
    brand: "generic",
    fallback: "Logitech Controller",
    products: {
      c216: "Logitech Dual Action",
      c21d: "Logitech F310",
      c21f: "Logitech F710",
    },
  },
  "146b": { brand: "generic", fallback: "Nacon / BigBen Controller", products: {} },
  "24c6": { brand: "xbox", fallback: "PowerA Controller", products: {} },
  "0079": { brand: "generic", fallback: "DragonRise Gamepad", products: {} },
  "1532": { brand: "generic", fallback: "Razer Controller", products: {} },
};

const VENDOR_NAMES: Record<string, string> = {
  "054c": "Sony",
  "045e": "Microsoft",
  "057e": "Nintendo",
  "28de": "Valve",
  "0f0d": "HORI",
  "2dc8": "8BitDo",
  "146b": "Nacon",
  "24c6": "PowerA",
  "1532": "Razer",
  "046d": "Logitech",
  "0079": "DragonRise",
  "0e6f": "PDP",
  "20d6": "PowerA",
  "0955": "NVIDIA",
};

export type ParsedPadId = {
  /** Device name as the browser reported it, with the id parenthetical stripped. */
  rawName: string;
  /** Best guess at a human name, using the vendor/product table above. */
  friendlyName: string;
  vendorId: string | null;
  productId: string | null;
  vendorName: string | null;
  brand: PadBrand;
  /** True when the browser remapped this pad to the standard layout. */
  declaredStandard: boolean;
};

/**
 * Gamepad.id has no agreed format. Chromium reports
 *   Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)
 * Firefox reports
 *   054c-09cc-Wireless Controller
 * and others report a bare name. Handle all three.
 */
export function parsePadId(id: string, mapping: string): ParsedPadId {
  const declaredStandard = /standard gamepad/i.test(id) || mapping === "standard";

  let vendorId: string | null = null;
  let productId: string | null = null;
  let rawName = id.trim();

  const chromium = id.match(
    /^(.*?)\s*\(.*?vendor:\s*([0-9a-f]{4})\s*product:\s*([0-9a-f]{4}).*\)\s*$/i,
  );
  const firefox = id.match(/^([0-9a-f]{4})-([0-9a-f]{4})-(.*)$/i);

  if (chromium) {
    rawName = chromium[1].trim();
    vendorId = chromium[2].toLowerCase();
    productId = chromium[3].toLowerCase();
  } else if (firefox) {
    vendorId = firefox[1].toLowerCase();
    productId = firefox[2].toLowerCase();
    rawName = firefox[3].trim();
  } else {
    rawName = id.replace(/\s*\((standard gamepad|xinput[^)]*)\)\s*$/i, "").trim();
  }

  if (!rawName) rawName = "Unknown Controller";

  const vendor = vendorId ? KNOWN[vendorId] : undefined;
  const friendlyName = vendor
    ? (productId && vendor.products[productId]) || vendor.fallback
    : rawName;

  return {
    rawName,
    friendlyName,
    vendorId,
    productId,
    vendorName: vendorId ? (VENDOR_NAMES[vendorId] ?? null) : null,
    brand: vendor?.brand ?? brandFromName(rawName),
    declaredStandard,
  };
}

function brandFromName(name: string): PadBrand {
  const n = name.toLowerCase();
  if (/dualsense|dualshock|playstation|sony|\bps[345]\b/.test(n)) return "playstation";
  if (/xbox|xinput/.test(n)) return "xbox";
  if (/switch|joy-?con|nintendo|pro controller/.test(n)) return "nintendo";
  return "generic";
}

const FACE_LABELS: Record<PadBrand, [string, string, string, string]> = {
  playstation: ["Cross", "Circle", "Square", "Triangle"],
  xbox: ["A", "B", "X", "Y"],
  nintendo: ["B", "A", "Y", "X"],
  generic: ["A", "B", "X", "Y"],
};

const SHOULDER_LABELS: Record<PadBrand, [string, string, string, string]> = {
  playstation: ["L1", "R1", "L2", "R2"],
  xbox: ["LB", "RB", "LT", "RT"],
  nintendo: ["L", "R", "ZL", "ZR"],
  generic: ["L1", "R1", "L2", "R2"],
};

const META_LABELS: Record<PadBrand, [string, string, string]> = {
  playstation: ["Share", "Options", "PS"],
  xbox: ["View", "Menu", "Guide"],
  nintendo: ["Minus", "Plus", "Home"],
  generic: ["Select", "Start", "Guide"],
};

/** Short label for a standard-mapping button index. */
export function buttonLabel(index: number, brand: PadBrand): string {
  const face = FACE_LABELS[brand];
  const shoulder = SHOULDER_LABELS[brand];
  const meta = META_LABELS[brand];

  if (index >= 0 && index <= 3) return face[index];
  if (index >= 4 && index <= 7) return shoulder[index - 4];
  if (index === 8) return meta[0];
  if (index === 9) return meta[1];
  if (index === 10) return "L3";
  if (index === 11) return "R3";
  if (index === 12) return "D-Up";
  if (index === 13) return "D-Down";
  if (index === 14) return "D-Left";
  if (index === 15) return "D-Right";
  if (index === 16) return meta[2];
  if (index === 17) return brand === "playstation" ? "Touchpad" : "Extra";
  return `B${index}`;
}

/** Axis label for the standard mapping. */
export function axisLabel(index: number): string {
  return (
    ["Left Stick X", "Left Stick Y", "Right Stick X", "Right Stick Y"][index] ??
    `Axis ${index}`
  );
}

/** Standard-mapping indices of the two analog triggers. */
export const TRIGGER_INDICES: readonly [number, number] = [6, 7];
