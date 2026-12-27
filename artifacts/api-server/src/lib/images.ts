import { ObjectStorageService } from "./objectStorage";
import { logger } from "./logger";

const storage = new ObjectStorageService();

/** True only for a file that was really uploaded to our storage. */
export async function uploadedImageExists(objectPath: string): Promise<boolean> {
  if (!/^\/objects\/[\w\-/]+(\.\w+)?$/.test(objectPath)) return false;
  try {
    await storage.getObjectEntityFile(objectPath);
    return true;
  } catch {
    return false;
  }
}

/** Takes stored image addresses (/api/storage/objects/...). A file that is already gone is fine. */
export async function deleteUploadedImages(urls: (string | null)[]): Promise<void> {
  await Promise.all(urls.map(async (url) => {
    if (!url?.startsWith("/api/storage/objects/")) return;
    try {
      const file = await storage.getObjectEntityFile(url.slice("/api/storage".length));
      await file.delete();
    } catch (err) {
      logger.warn({ err, url }, "Could not delete photo");
    }
  }));
}
