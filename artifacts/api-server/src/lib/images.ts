import { deletePhoto, fetchPhoto } from "./photos";
import { logger } from "./logger";

/** True only for a file that was really uploaded to our storage. */
export async function uploadedImageExists(objectPath: string): Promise<boolean> {
  try {
    return !!(await fetchPhoto(objectPath, "HEAD"));
  } catch (err) {
    logger.warn({ err, objectPath }, "Could not check photo");
    return false;
  }
}

/** Takes stored image addresses (/api/storage/objects/...). A file that is already gone is fine. */
export async function deleteUploadedImages(urls: (string | null)[]): Promise<void> {
  await Promise.all(urls.map(async (url) => {
    if (!url?.startsWith("/api/storage/objects/")) return;
    try {
      await deletePhoto(url.slice("/api/storage".length));
    } catch (err) {
      logger.warn({ err, url }, "Could not delete photo");
    }
  }));
}
