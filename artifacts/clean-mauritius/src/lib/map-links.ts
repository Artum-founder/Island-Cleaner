/**
 * Reads a location out of what people paste from Google Maps or Apple Maps:
 * a full link, or the coordinates themselves. Nothing here calls a paid service.
 */
import { readPlaceId, readPlusCode, type Point } from "./map-codes";

/** `approximate` means it came from a place id, so the person should check the pin. */
export type LatLng = Point & { approximate?: boolean };

const NUMBER = "(-?\\d{1,3}(?:\\.\\d+)?)";
const PAIR = `${NUMBER}\\s*,\\s*${NUMBER}`;

// Most exact first: the place itself, then the pin in the address, then the map's centre.
const IN_LINK = [
  new RegExp(`!3d${NUMBER}!4d${NUMBER}`),
  new RegExp(`[?&](?:q|query|ll|coordinate|daddr|destination)=(?:loc:)?\\s*${PAIR}`),
  new RegExp(`/maps/(?:search|place|dir)/\\s*${PAIR}`),
  new RegExp(`[?&](?:center|markers)=${PAIR}`),
  new RegExp(`@${PAIR}`),
];

function valid(latitude: number, longitude: number): LatLng | null {
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}

function decode(text: string) {
  try { return decodeURIComponent(text); } catch { return text; }
}

/** The first web address in the text; shared messages often include the place name too. */
export function findLink(text: string): string | null {
  return text.match(/https?:\/\/[^\s<>"]+/i)?.[0] ?? null;
}

/** `near` completes short Plus Codes: the pin or city already on screen. */
export function readCoordinates(text: string, near: Point | null = null): LatLng | null {
  const link = findLink(text);
  if (link) {
    // "+" means a space in a link, while a Plus Code's own "+" arrives as %2B.
    const url = decode(link.replace(/\+/g, " "));
    for (const pattern of IN_LINK) {
      const m = url.match(pattern);
      if (m) return valid(Number(m[1]), Number(m[2]));
    }
    const place = readPlaceId(url);
    const code = readPlusCode(url, place ?? near) ?? readPlusCode(decode(link), place ?? near);
    return code ?? (place && { ...place, approximate: true });
  }
  const code = readPlusCode(text, near);
  if (code) return code;
  // Plain coordinates: "-20.0064, 57.5805" or "20.0064° S, 57.5805° E".
  const m = text.trim().match(/^\(?\s*(-?\d{1,3}\.\d+)\s*°?\s*([NS])?\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*°?\s*([EW])?\s*\)?$/i);
  if (!m) return null;
  const sign = (value: string, side: string | undefined) =>
    /[SW]/i.test(side ?? "") ? -Math.abs(Number(value)) : Number(value);
  return valid(sign(m[1], m[2]), sign(m[3], m[4]));
}
