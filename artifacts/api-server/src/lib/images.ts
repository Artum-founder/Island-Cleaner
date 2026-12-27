import { ObjectStorageService } from "./objectStorage";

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
