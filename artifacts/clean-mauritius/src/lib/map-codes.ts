/**
 * Google's phone app often shares a link with no coordinates, only a "Plus Code" or an
 * internal place id. Both can be turned into a location with plain arithmetic, for free.
 */
export type Point = { latitude: number; longitude: number };

// ── Plus Codes (Open Location Code), e.g. "87G8P2X7+5G" or the short "P2X7+5G" ──
const DIGITS = "23456789CFGHJMPQRVWX";
const STEPS = [20, 1, 0.05, 0.0025, 0.000125];
const PLUS_CODE = /(?:^|[^A-Z0-9])([23456789CFGHJMPQRVWX]{4}(?:[23456789CFGHJMPQRVWX]{4})?\+[23456789CFGHJMPQRVWX]{2,3})(?![A-Z0-9])/i;

function decodeFull(code: string): Point {
  const digits = code.replace("+", "");
  let latitude = -90, longitude = -180, height = 20, width = 20;
  for (let i = 0; i < 5 && i * 2 + 1 < digits.length; i++) {
    latitude += DIGITS.indexOf(digits[i * 2]) * STEPS[i];
    longitude += DIGITS.indexOf(digits[i * 2 + 1]) * STEPS[i];
    height = width = STEPS[i];
  }
  if (digits.length > 10) {
    const extra = DIGITS.indexOf(digits[10]);
    height /= 5;
    width /= 4;
    latitude += Math.floor(extra / 4) * height;
    longitude += (extra % 4) * width;
  }
  return { latitude: latitude + height / 2, longitude: longitude + width / 2 };
}

function firstEight(at: Point) {
  let latitude = at.latitude + 90, longitude = at.longitude + 180, code = "";
  for (let i = 0; i < 4; i++) {
    const a = Math.floor(latitude / STEPS[i] + 1e-9), b = Math.floor(longitude / STEPS[i] + 1e-9);
    code += DIGITS[a] + DIGITS[b];
    latitude -= a * STEPS[i];
    longitude -= b * STEPS[i];
  }
  return code;
}

/** A short code leaves out the region, so it needs a place nearby to complete it. */
export function readPlusCode(text: string, near: Point | null): Point | null {
  const code = text.match(PLUS_CODE)?.[1].toUpperCase();
  if (!code) return null;
  if (code.indexOf("+") === 8) return decodeFull(code);
  if (!near) return null;
  const at = decodeFull(firstEight(near).slice(0, 4) + code);
  // A 4+2 code repeats every degree; take the copy closest to the reference.
  for (const axis of ["latitude", "longitude"] as const) {
    if (near[axis] + 0.5 < at[axis]) at[axis] -= 1;
    else if (near[axis] - 0.5 > at[axis]) at[axis] += 1;
  }
  return at;
}

// ── Google place ids ("0x89c259a9b3117469:0x…"): the first half is an S2 map cell ──
const POSITION_TO_IJ = [[0, 1, 3, 2], [0, 2, 3, 1], [3, 2, 0, 1], [3, 1, 0, 2]];
const POSITION_TO_TURN = [1, 0, 0, 3];

export function readPlaceId(link: string): Point | null {
  const hex = link.match(/(?:ftid=|!1s)0x([0-9a-f]{12,16}):0x[0-9a-f]+/i)?.[1];
  if (!hex) return null;
  const id = BigInt(`0x${hex}`);
  const face = Number(id >> BigInt(61));
  let zeros = 0;
  while (zeros < 60 && ((id >> BigInt(zeros)) & BigInt(1)) === BigInt(0)) zeros++;
  const level = 30 - zeros / 2;
  // Anything coarser than about 150 m is too vague to place a pin.
  if (face > 5 || !Number.isInteger(level) || level < 16) return null;

  let i = 0, j = 0, turn = face & 1;
  for (let k = 0; k < level; k++) {
    const position = Number((id >> BigInt(59 - 2 * k)) & BigInt(3));
    const ij = POSITION_TO_IJ[turn][position];
    i = i * 2 + (ij >> 1);
    j = j * 2 + (ij & 1);
    turn ^= POSITION_TO_TURN[position];
  }
  const curve = (n: number) => {
    const t = (n + 0.5) / 2 ** level;
    return t >= 0.5 ? (4 * t * t - 1) / 3 : (1 - 4 * (1 - t) * (1 - t)) / 3;
  };
  const u = curve(i), v = curve(j);
  const [x, y, z] = [[1, u, v], [-u, 1, v], [-u, -v, 1], [-1, -v, -u], [v, -1, -u], [v, u, -1]][face];
  const degrees = 180 / Math.PI;
  return { latitude: Math.atan2(z, Math.hypot(x, y)) * degrees, longitude: Math.atan2(y, x) * degrees };
}
