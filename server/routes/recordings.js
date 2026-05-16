import { Router } from "express";
import multer from "multer";
import { RecordingsRepo, FlowsRepo } from "../db.js";
import { getStorage } from "../storage.js";
import { genId } from "../util.js";

const MAX_RECORDINGS_PER_FLOW = 2;
const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
const MAX_POSTER_LEN = 300_000;

// Memory storage: multer keeps the upload in a buffer rather than writing
// to disk. This works the same way locally and on Vercel — the storage
// driver decides whether to flush it to disk or upload to Vercel Blob.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

const router = Router();

router.get("/:id", async (req, res, next) => {
  try {
    const rec = await RecordingsRepo.get(req.params.id);
    if (!rec) return res.status(404).json({ error: "Recording not found" });
    res.json({ recording: rec });
  } catch (e) { next(e); }
});

// Streams the video file with HTTP Range support for local storage, or
// redirects to a CDN URL for blob storage. The driver does the work.
router.get("/:id/video", async (req, res, next) => {
  try {
    const rec = await RecordingsRepo.get(req.params.id);
    if (!rec) return res.status(404).json({ error: "Recording not found" });
    const storage = await getStorage();
    storage.serve(req, res, rec);
  } catch (e) { next(e); }
});

router.post("/flow/:flowId", upload.single("video"), async (req, res, next) => {
  try {
    const flowId = req.params.flowId;
    const flow = await FlowsRepo.get(flowId);
    if (!flow) return res.status(404).json({ error: "Flow not found" });

    const count = await RecordingsRepo.countForFlow(flowId);
    if (count >= MAX_RECORDINGS_PER_FLOW) {
      return res.status(409).json({
        error: `Each flow can hold at most ${MAX_RECORDINGS_PER_FLOW} recordings. Delete one first.`,
      });
    }
    if (!req.file) return res.status(400).json({ error: "No video file uploaded" });

    let steps = [];
    try { steps = JSON.parse(req.body.steps || "[]"); } catch {}

    let posterDataUrl = "";
    if (typeof req.body.posterDataUrl === "string"
        && req.body.posterDataUrl.startsWith("data:image/")
        && req.body.posterDataUrl.length <= MAX_POSTER_LEN) {
      posterDataUrl = req.body.posterDataUrl;
    }

    const id = `REC-${genId(10)}`;
    const ext = req.file.mimetype?.includes("mp4") ? ".mp4" : ".webm";
    const filename = `${id}${ext}`;

    const storage = await getStorage();
    const { blobUrl } = await storage.save({
      buffer: req.file.buffer,
      filename,
      contentType: req.file.mimetype || "video/webm",
    });

    const rec = await RecordingsRepo.insert({
      id,
      flowId,
      recordedAt: parseInt(req.body.recordedAt, 10) || Date.now(),
      durationMs: parseInt(req.body.durationMs, 10) || 0,
      stepCount: steps.length || parseInt(req.body.stepCount, 10) || 0,
      hasAudio: req.body.hasAudio === "true" || req.body.hasAudio === "1",
      mimeType: req.file.mimetype || "video/webm",
      sizeBytes: req.file.size,
      originalSizeBytes: parseInt(req.body.originalSizeBytes, 10) || req.file.size,
      bitrateKbps: parseInt(req.body.bitrateKbps, 10) || 0,
      steps,
      filename,
      label: req.body.label || "",
      posterDataUrl,
      blobUrl: blobUrl || "",
    });

    res.status(201).json({ recording: rec });
  } catch (e) { next(e); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const rec = await RecordingsRepo.update(req.params.id, { label: req.body?.label || "" });
    if (!rec) return res.status(404).json({ error: "Recording not found" });
    res.json({ recording: rec });
  } catch (e) { next(e); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const rec = await RecordingsRepo.remove(req.params.id);
    if (!rec) return res.status(404).json({ error: "Recording not found" });
    const storage = await getStorage();
    await storage.remove({ filename: rec.filename, blobUrl: rec.blobUrl });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.use((err, _req, res, _next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "Video too large. Try a shorter recording or lower bitrate." });
  }
  console.error("recordings route error:", err);
  res.status(500).json({ error: err.message || "Upload failed" });
});

export default router;
