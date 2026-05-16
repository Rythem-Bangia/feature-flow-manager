// Centralised env access so we don't sprinkle process.env.* everywhere.
// Reads from .env in local dev (Vite/Vercel inject envs in their own way).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Lightweight .env loader so contributors don't need an extra dependency.
// Vercel injects envs directly, so this is a no-op in production.
function loadDotEnv() {
  const dotenvPath = path.resolve(__dirname, "..", ".env");
  if (!fs.existsSync(dotenvPath)) return;
  for (const line of fs.readFileSync(dotenvPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadDotEnv();

export const env = {
  // Database
  databaseUrl: process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || `file:${path.join(__dirname, "data", "flowspace.db")}`,
  databaseAuthToken: process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN || undefined,

  // Storage: defaults to local disk; set BLOB_READ_WRITE_TOKEN (Vercel-style)
  // or STORAGE_DRIVER=blob to switch to Vercel Blob in production.
  storageDriver: process.env.STORAGE_DRIVER || (process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "local"),
  blobReadWriteToken: process.env.BLOB_READ_WRITE_TOKEN || undefined,
  localStorageDir: process.env.FLOWSPACE_STORAGE_DIR || path.join(__dirname, "storage", "videos"),

  // CORS allowlist for production. Comma-separated; empty means allow-all.
  corsOrigins: (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  // Server
  port: parseInt(process.env.PORT || "3001", 10),
  nodeEnv: process.env.NODE_ENV || "development",
};
