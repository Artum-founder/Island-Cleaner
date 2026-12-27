import { Router, type IRouter, type Request, type Response } from "express";
import { Readable } from "stream";
import { RequestUploadUrlBody, RequestUploadUrlResponse } from "@workspace/api-zod";
import { createUpload, fetchPhoto, PHOTO_TYPES } from "../lib/photos";

const router: IRouter = Router();

/** The client asks for an address, then uploads the photo straight to it. */
router.post("/storage/uploads/request-url", async (req: Request, res: Response) => {
  const parsed = RequestUploadUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { name, size, contentType } = parsed.data;
  if (!PHOTO_TYPES.includes(contentType) || size > 20 * 1024 * 1024) {
    res.status(400).json({ error: "Only photos up to 20 MB can be uploaded" });
    return;
  }
  try {
    const upload = await createUpload();
    res.json(RequestUploadUrlResponse.parse({ ...upload, metadata: { name, size, contentType } }));
  } catch (err) {
    req.log.error({ err }, "Error generating upload URL");
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
});

router.get("/storage/objects/*path", async (req: Request, res: Response) => {
  const raw = req.params.path;
  const path = Array.isArray(raw) ? raw.join("/") : raw;
  try {
    const photo = await fetchPhoto(`/objects/${path}`);
    if (!photo?.body) {
      res.status(404).json({ error: "Object not found" });
      return;
    }
    for (const header of ["content-type", "content-length"]) {
      const value = photo.headers.get(header);
      if (value) res.setHeader(header, value);
    }
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    Readable.fromWeb(photo.body as Parameters<typeof Readable.fromWeb>[0]).pipe(res);
  } catch (err) {
    req.log.error({ err }, "Error serving object");
    res.status(500).json({ error: "Failed to serve object" });
  }
});

export default router;
