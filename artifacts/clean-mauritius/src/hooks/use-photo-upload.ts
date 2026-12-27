import { useState } from "react";
import { useUpload } from "@workspace/object-storage-web";
import { toast } from "@/hooks/use-toast";
import { isDemoActive } from "@/demo/backend";

const MAX_SIDE = 1600;

/** Shrinks big phone photos to a JPEG so they upload quickly on mobile data. */
async function downscale(file: File, maxSide: number): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    if (scale === 1 && file.type === "image/jpeg" && file.size < 600_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    // The browser could not read it (some HEIC files); send the original.
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const toDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export function usePhotoUpload(maxSide = MAX_SIDE) {
  const [isBusy, setIsBusy] = useState(false);
  const { uploadFile } = useUpload({
    onError: (err) =>
      toast({ title: "Photo did not upload", description: err.message, variant: "destructive" }),
  });

  /** Resolves to the stored path, or null when the upload failed (a toast has been shown). */
  const upload = async (file: File): Promise<string | null> => {
    setIsBusy(true);
    try {
      // The demo keeps a small copy in the browser instead of uploading it.
      if (isDemoActive()) return await toDataUrl(await downscale(file, 640));
      const res = await uploadFile(await downscale(file, maxSide));
      return res?.objectPath ?? null;
    } finally {
      setIsBusy(false);
    }
  };

  return { upload, isUploading: isBusy };
}
