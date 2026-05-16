import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Route DB + uploaded videos into a throwaway temp dir for the whole test
// run. Must happen before any "../db.js" or "../storage.js" import — vitest
// loads setup files first, so this is safe.
const TMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "flowspace-tests-"));
process.env.FLOWSPACE_DB_PATH = path.join(TMP_ROOT, "test.db");
process.env.FLOWSPACE_STORAGE_DIR = path.join(TMP_ROOT, "videos");
process.env.STORAGE_DRIVER = "local";
// Make sure no Vercel Blob token leaks in from the dev shell — that would
// flip the driver to "blob" via env.js auto-detection.
delete process.env.BLOB_READ_WRITE_TOKEN;
fs.mkdirSync(process.env.FLOWSPACE_STORAGE_DIR, { recursive: true });
