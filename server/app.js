import express from "express";
import cors from "cors";
import morgan from "morgan";
import flowsRoute from "./routes/flows.js";
import recordingsRoute from "./routes/recordings.js";
import settingsRoute from "./routes/settings.js";
import { env } from "./env.js";
import { ready } from "./db.js";

// Factory returning a fully wired Express app. `index.js` calls listen on
// it for normal dev, `tests/` mount it through supertest, and the Vercel
// adapter forwards serverless requests through it.
export function createApp({ logger = "dev" } = {}) {
  const app = express();

  // CORS: empty allowlist falls back to "permit all" (useful in local dev
  // and tests). In production set CORS_ORIGINS=https://your-domain.com.
  if (env.corsOrigins.length === 0) {
    app.use(cors());
  } else {
    app.use(cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        cb(null, env.corsOrigins.includes(origin));
      },
    }));
  }

  if (logger) app.use(morgan(logger));
  app.use(express.json({ limit: "1mb" }));

  // Block requests until the schema migrations have finished. On long-lived
  // servers this resolves immediately after boot; on Vercel it gates the
  // very first cold-start request.
  app.use(async (_req, _res, next) => {
    try { await ready; next(); }
    catch (e) { next(e); }
  });

  app.get("/api/health", (_req, res) => res.json({
    ok: true,
    ts: Date.now(),
    storage: env.storageDriver,
    env: env.nodeEnv,
  }));

  app.use("/api/flows", flowsRoute);
  app.use("/api/recordings", recordingsRoute);
  app.use("/api/settings", settingsRoute);

  app.use((err, _req, res, _next) => {
    console.error("server error:", err);
    res.status(500).json({ error: err.message || "Internal error" });
  });

  return app;
}
