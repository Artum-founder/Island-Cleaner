/**
 * Photos are kept in Island Cleaner's own private storage bucket and served through this API.
 * The app stores them as /objects/uploads/<id>.
 */
import { randomUUID } from "crypto";
import { serviceHeaders, supabaseUrl } from "./supabase";

const BUCKET = process.env.REPLIT_DEPLOYMENT ? "island-cleaner" : "island-cleaner-dev";
/** No SVG: it can carry scripts. The bucket enforces the same list. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"];
const OBJECT_PATH = /^\/objects\/uploads\/[\w-]+$/;

const storage = (path: string, init: RequestInit = {}) =>
  fetch(`${supabaseUrl()}/storage/v1${path}`, {
    ...init,
    headers: { ...serviceHeaders(), ...init.headers },
    signal: init.signal ?? AbortSignal.timeout(20_000),
  });

const key = (objectPath: string) => `${BUCKET}/${objectPath.slice("/objects/".length)}`;

/** A one-time address the browser uploads a new photo to. */
export async function createUpload(): Promise<{ uploadURL: string; objectPath: string }> {
  const objectPath = `/objects/uploads/${randomUUID()}`;
  const response = await storage(`/object/upload/sign/${key(objectPath)}`, { method: "POST" });
  if (!response.ok) throw new Error(`Could not sign an upload (${response.status})`);
  const { url } = (await response.json()) as { url: string };
  return { uploadURL: `${supabaseUrl()}/storage/v1${url}`, objectPath };
}

/** Null when there is no such photo. */
export async function fetchPhoto(objectPath: string, method: "GET" | "HEAD" = "GET"): Promise<Response | null> {
  if (!OBJECT_PATH.test(objectPath)) return null;
  const response = await storage(`/object/${key(objectPath)}`, { method });
  // Supabase answers 400 as well as 404 for a missing file.
  if (response.status === 400 || response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not read a photo (${response.status})`);
  return response;
}

export async function deletePhoto(objectPath: string): Promise<void> {
  if (!OBJECT_PATH.test(objectPath)) return;
  const response = await storage(`/object/${key(objectPath)}`, { method: "DELETE" });
  if (!response.ok && response.status !== 400 && response.status !== 404) {
    throw new Error(`Could not delete a photo (${response.status})`);
  }
}
