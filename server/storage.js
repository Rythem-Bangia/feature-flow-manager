import fs from "node:fs";
import path from "node:path";
import { env } from "./env.js";

// Public surface shared by both drivers:
//   save({ buffer, filename, contentType })  →  { filename, blobUrl }
//   remove({ filename, blobUrl })            →  void
//   serve(req, res, recording)               →  void (streams local file or redirects to blob)
//
// The route layer doesn't need to know which driver is active.

// ------- Local disk driver -------
const LOCAL_DIR = env.localStorageDir;

function ensureLocalDir() {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
}

const localDriver = {
  name: "local",

  async save({ buffer, filename }) {
    ensureLocalDir();
    const full = path.join(LOCAL_DIR, filename);
    await fs.promises.writeFile(full, buffer);
    return { filename, blobUrl: "" };
  },

  async remove({ filename }) {
    if (!filename) return;
    try { await fs.promises.unlink(path.join(LOCAL_DIR, filename)); } catch {}
  },

  serve(req, res, rec) {
    const full = path.join(LOCAL_DIR, rec.filename);
    if (!fs.existsSync(full)) { res.status(404).json({ error: "Video file missing" }); return; }
    const stat = fs.statSync(full);
    const total = stat.size;
    const range = req.headers.range;
    res.setHeader("Content-Type", rec.mimeType || "video/webm");
    res.setHeader("Accept-Ranges", "bytes");

    if (range) {
      const m = /bytes=(\d+)-(\d*)/.exec(range);
      if (!m) { res.status(416).end(); return; }
      const start = parseInt(m[1], 10);
      const end = m[2] ? parseInt(m[2], 10) : total - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= total) {
        res.status(416).setHeader("Content-Range", `bytes */${total}`).end();
        return;
      }
      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
      res.setHeader("Content-Length", end - start + 1);
      fs.createReadStream(full, { start, end }).pipe(res);
    } else {
      res.setHeader("Content-Length", total);
      fs.createReadStream(full).pipe(res);
    }
  },
};

// ------- Vercel Blob driver (lazy-loaded) -------
let blobDriverPromise = null;

function loadBlobDriver() {
  if (!blobDriverPromise) {
    blobDriverPromise = import("@vercel/blob").then(({ put, del }) => ({
      name: "blob",

      async save({ buffer, filename, contentType }) {
        const result = await put(`videos/${filename}`, buffer, {
          access: "public",
          contentType: contentType || "video/webm",
          token: env.blobReadWriteToken,
          addRandomSuffix: false,
          // Cache aggressively at the CDN — the file is immutable per filename.
          cacheControlMaxAge: 60 * 60 * 24 * 30,
        });
        return { filename, blobUrl: result.url };
      },

      async remove({ blobUrl }) {
        if (!blobUrl) return;
        try { await del(blobUrl, { token: env.blobReadWriteToken }); } catch {}
      },

      // Blob URLs are public CDN URLs that already honour HTTP Range
      // requests; redirect the client straight at them so the video never
      // streams through the serverless function (which would burn invocations
      // and bandwidth budget).
      serve(_req, res, rec) {
        if (!rec.blobUrl) { res.status(404).json({ error: "Video file missing" }); return; }
        res.redirect(302, rec.blobUrl);
      },
    }));
  }
  return blobDriverPromise;
}

export async function getStorage() {
  if (env.storageDriver === "blob") return loadBlobDriver();
  return localDriver;
}

// Re-export for tests / cascade-delete logic that needs the dir path.
export const VIDEO_DIR = LOCAL_DIR;
