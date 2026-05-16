import { createClient } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { env } from "./env.js";
import { genId } from "./util.js";

// libSQL works against:
//   * local files (DATABASE_URL=file:./data/flowspace.db)  — for dev
//   * in-memory  (DATABASE_URL=:memory:)                   — for tests
//   * Turso     (DATABASE_URL=libsql://… + auth token)     — for production
// The same async API serves all three. We treat sqlite specifics (ATTACH /
// PRAGMA) as a no-op against remote Turso.
const url = process.env.FLOWSPACE_DB_PATH
  ? (process.env.FLOWSPACE_DB_PATH === ":memory:" ? ":memory:" : `file:${process.env.FLOWSPACE_DB_PATH}`)
  : env.databaseUrl;

if (url.startsWith("file:")) {
  const filePath = url.slice("file:".length);
  if (filePath && filePath !== ":memory:") {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
}

export const db = createClient({
  url,
  authToken: env.databaseAuthToken,
});

const isRemote = url.startsWith("libsql://") || url.startsWith("https://");

async function exec(sql, args = []) {
  return db.execute({ sql, args });
}

// One-shot migration block. Runs every server start; CREATE TABLE IF NOT
// EXISTS makes it idempotent and the ALTERs are wrapped in try/catch since
// libsql throws "duplicate column" on re-runs.
async function migrate() {
  if (!isRemote) {
    try { await db.execute("PRAGMA foreign_keys = ON"); } catch {}
  }
  await db.batch([
    `CREATE TABLE IF NOT EXISTS flows (
      id           TEXT PRIMARY KEY,
      createdAt    INTEGER NOT NULL,
      updatedAt    INTEGER NOT NULL,
      title        TEXT NOT NULL DEFAULT '',
      description  TEXT NOT NULL DEFAULT '',
      notes        TEXT NOT NULL DEFAULT '',
      priority     TEXT NOT NULL DEFAULT 'medium',
      status       TEXT NOT NULL DEFAULT 'idea',
      tags         TEXT NOT NULL DEFAULT '[]',
      type         TEXT NOT NULL DEFAULT 'feature'
    )`,
    `CREATE TABLE IF NOT EXISTS recordings (
      id                TEXT PRIMARY KEY,
      flowId            TEXT NOT NULL,
      recordedAt        INTEGER NOT NULL,
      durationMs        INTEGER NOT NULL DEFAULT 0,
      stepCount         INTEGER NOT NULL DEFAULT 0,
      hasAudio          INTEGER NOT NULL DEFAULT 0,
      mimeType          TEXT NOT NULL DEFAULT 'video/webm',
      sizeBytes         INTEGER NOT NULL DEFAULT 0,
      originalSizeBytes INTEGER NOT NULL DEFAULT 0,
      bitrateKbps       INTEGER NOT NULL DEFAULT 0,
      steps             TEXT NOT NULL DEFAULT '[]',
      filename          TEXT NOT NULL,
      label             TEXT NOT NULL DEFAULT '',
      posterDataUrl     TEXT NOT NULL DEFAULT '',
      blobUrl           TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (flowId) REFERENCES flows(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS flow_links (
      flowId       TEXT NOT NULL,
      linkedFlowId TEXT NOT NULL,
      PRIMARY KEY (flowId, linkedFlowId),
      FOREIGN KEY (flowId) REFERENCES flows(id) ON DELETE CASCADE,
      FOREIGN KEY (linkedFlowId) REFERENCES flows(id) ON DELETE CASCADE
    )`,
  ], "write");

  // Idempotent column additions for older databases.
  for (const sql of [
    "ALTER TABLE flows ADD COLUMN type TEXT NOT NULL DEFAULT 'feature'",
    "ALTER TABLE recordings ADD COLUMN posterDataUrl TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE recordings ADD COLUMN blobUrl TEXT NOT NULL DEFAULT ''",
  ]) {
    try { await exec(sql); } catch {}
  }
}

// Run migrations on module load and expose a promise the routes can await
// before serving requests. Vercel serverless functions effectively await
// this on the first cold start; long-lived servers await it once at boot.
export const ready = migrate();

// ---------------- Repository helpers ----------------

function parseTags(s) {
  if (!s) return [];
  try { const v = JSON.parse(s); return Array.isArray(v) ? v : []; }
  catch { return []; }
}

function parseSteps(s) {
  if (!s) return [];
  try { const v = JSON.parse(s); return Array.isArray(v) ? v : []; }
  catch { return []; }
}

function flowSummary(row) {
  return {
    id: row.id,
    title: row.title || "",
    type: row.type || "feature",
    status: row.status || "idea",
  };
}

function mapFlow(row, recs, links = []) {
  return {
    id: row.id,
    createdAt: Number(row.createdAt),
    updatedAt: Number(row.updatedAt),
    title: row.title || "",
    description: row.description || "",
    notes: row.notes || "",
    priority: row.priority || "medium",
    status: row.status || "idea",
    tags: parseTags(row.tags),
    type: row.type || "feature",
    recordings: recs,
    links,
  };
}

async function loadLinkAdjacency() {
  const r = await db.execute("SELECT flowId, linkedFlowId FROM flow_links");
  const adj = new Map();
  for (const row of r.rows) {
    const a = row.flowId;
    const b = row.linkedFlowId;
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a).add(b);
    adj.get(b).add(a);
  }
  return adj;
}

function resolveLinkSummaries(flowId, adj, byId) {
  const ids = adj.get(flowId);
  if (!ids || ids.size === 0) return [];
  return [...ids]
    .map((id) => byId.get(id))
    .filter(Boolean)
    .sort((a, b) => a.title.localeCompare(b.title));
}

function mapRecording(row) {
  return {
    id: row.id,
    flowId: row.flowId,
    recordedAt: Number(row.recordedAt),
    durationMs: Number(row.durationMs || 0),
    stepCount: Number(row.stepCount || 0),
    hasAudio: !!Number(row.hasAudio),
    mimeType: row.mimeType || "video/webm",
    sizeBytes: Number(row.sizeBytes || 0),
    originalSizeBytes: Number(row.originalSizeBytes || row.sizeBytes || 0),
    bitrateKbps: Number(row.bitrateKbps || 0),
    label: row.label || "",
    posterDataUrl: row.posterDataUrl || "",
  };
}

export const LinksRepo = {
  async link(a, b) {
    await ready;
    if (!a || !b || a === b) return;
    const exists = await FlowsRepo.get(a);
    const target = await FlowsRepo.get(b);
    if (!exists || !target) throw new Error("Flow not found");
    await db.execute({
      sql: `INSERT OR IGNORE INTO flow_links (flowId, linkedFlowId) VALUES (?, ?), (?, ?)`,
      args: [a, b, b, a],
    });
  },

  async unlink(a, b) {
    await ready;
    await db.execute({
      sql: `DELETE FROM flow_links
            WHERE (flowId = ? AND linkedFlowId = ?) OR (flowId = ? AND linkedFlowId = ?)`,
      args: [a, b, b, a],
    });
  },
};

export const FlowsRepo = {
  async list() {
    await ready;
    const flowsRes = await db.execute("SELECT * FROM flows ORDER BY createdAt DESC");
    const recsRes = await db.execute(
      "SELECT id, flowId, recordedAt, durationMs, stepCount, hasAudio, mimeType, sizeBytes, originalSizeBytes, bitrateKbps, label, posterDataUrl FROM recordings ORDER BY recordedAt ASC",
    );
    const recsByFlow = new Map();
    for (const r of recsRes.rows) {
      const rec = mapRecording(r);
      if (!recsByFlow.has(rec.flowId)) recsByFlow.set(rec.flowId, []);
      recsByFlow.get(rec.flowId).push(rec);
    }
    const adj = await loadLinkAdjacency();
    const summaries = new Map(
      flowsRes.rows.map((f) => [f.id, flowSummary(f)]),
    );
    return flowsRes.rows.map((f) => mapFlow(
      f,
      recsByFlow.get(f.id) || [],
      resolveLinkSummaries(f.id, adj, summaries),
    ));
  },

  async get(id) {
    await ready;
    const flowRes = await db.execute({ sql: "SELECT * FROM flows WHERE id = ?", args: [id] });
    if (flowRes.rows.length === 0) return null;
    const recsRes = await db.execute({
      sql: "SELECT id, flowId, recordedAt, durationMs, stepCount, hasAudio, mimeType, sizeBytes, originalSizeBytes, bitrateKbps, label, posterDataUrl FROM recordings WHERE flowId = ? ORDER BY recordedAt ASC",
      args: [id],
    });
    const adj = await loadLinkAdjacency();
    const linkedIds = adj.get(id);
    let links = [];
    if (linkedIds && linkedIds.size > 0) {
      const placeholders = [...linkedIds].map(() => "?").join(",");
      const linkedRes = await db.execute({
        sql: `SELECT id, title, type, status FROM flows WHERE id IN (${placeholders})`,
        args: [...linkedIds],
      });
      links = linkedRes.rows.map(flowSummary).sort((a, b) => a.title.localeCompare(b.title));
    }
    return mapFlow(flowRes.rows[0], recsRes.rows.map(mapRecording), links);
  },

  async insert(input) {
    await ready;
    const now = Date.now();
    const id = input.id || `FL-${genId(8)}`;
    await db.execute({
      sql: `INSERT INTO flows (id, createdAt, updatedAt, title, description, notes, priority, status, tags, type)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id, now, now,
        input.title || "",
        input.description || "",
        input.notes || "",
        input.priority || "medium",
        input.status || "idea",
        JSON.stringify(input.tags || []),
        input.type || "feature",
      ],
    });
    return this.get(id);
  },

  async update(id, patch) {
    await ready;
    const cur = await this.get(id);
    if (!cur) return null;
    const merged = {
      title: patch.title ?? cur.title,
      description: patch.description ?? cur.description,
      notes: patch.notes ?? cur.notes,
      priority: patch.priority ?? cur.priority,
      status: patch.status ?? cur.status,
      tags: JSON.stringify(patch.tags ?? cur.tags ?? []),
      type: patch.type ?? cur.type,
      updatedAt: Date.now(),
    };
    await db.execute({
      sql: `UPDATE flows SET title=?, description=?, notes=?, priority=?, status=?, tags=?, type=?, updatedAt=? WHERE id=?`,
      args: [merged.title, merged.description, merged.notes, merged.priority, merged.status, merged.tags, merged.type, merged.updatedAt, id],
    });
    return this.get(id);
  },

  async remove(id) {
    await ready;
    const recsRes = await db.execute({ sql: "SELECT id, filename, blobUrl FROM recordings WHERE flowId = ?", args: [id] });
    await db.execute({ sql: "DELETE FROM recordings WHERE flowId = ?", args: [id] });
    await db.execute({ sql: "DELETE FROM flows WHERE id = ?", args: [id] });
    return recsRes.rows.map((r) => ({ id: r.id, filename: r.filename, blobUrl: r.blobUrl }));
  },
};

export const RecordingsRepo = {
  async get(id) {
    await ready;
    const r = await db.execute({ sql: "SELECT * FROM recordings WHERE id = ?", args: [id] });
    if (r.rows.length === 0) return null;
    return { ...mapRecording(r.rows[0]), steps: parseSteps(r.rows[0].steps), filename: r.rows[0].filename, blobUrl: r.rows[0].blobUrl };
  },

  async countForFlow(flowId) {
    await ready;
    const r = await db.execute({ sql: "SELECT COUNT(*) as c FROM recordings WHERE flowId = ?", args: [flowId] });
    return Number(r.rows[0].c);
  },

  async insert(rec) {
    await ready;
    const id = rec.id || `REC-${genId(10)}`;
    await db.execute({
      sql: `INSERT INTO recordings (
        id, flowId, recordedAt, durationMs, stepCount, hasAudio,
        mimeType, sizeBytes, originalSizeBytes, bitrateKbps, steps,
        filename, label, posterDataUrl, blobUrl
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        rec.flowId,
        rec.recordedAt || Date.now(),
        rec.durationMs || 0,
        rec.stepCount || 0,
        rec.hasAudio ? 1 : 0,
        rec.mimeType || "video/webm",
        rec.sizeBytes || 0,
        rec.originalSizeBytes || rec.sizeBytes || 0,
        rec.bitrateKbps || 0,
        JSON.stringify(rec.steps || []),
        rec.filename || "",
        rec.label || "",
        rec.posterDataUrl || "",
        rec.blobUrl || "",
      ],
    });
    return this.get(id);
  },

  async update(id, patch) {
    await ready;
    const cur = await this.get(id);
    if (!cur) return null;
    const label = patch.label ?? cur.label;
    await db.execute({ sql: "UPDATE recordings SET label = ? WHERE id = ?", args: [label, id] });
    return this.get(id);
  },

  async remove(id) {
    await ready;
    const cur = await this.get(id);
    if (!cur) return null;
    await db.execute({ sql: "DELETE FROM recordings WHERE id = ?", args: [id] });
    return cur;
  },
};

export const SettingsRepo = {
  async getAll() {
    await ready;
    const r = await db.execute("SELECT key, value FROM settings");
    const obj = {};
    for (const row of r.rows) obj[row.key] = row.value;
    return obj;
  },

  async patch(obj) {
    await ready;
    const entries = Object.entries(obj || {}).filter(([_k, v]) => typeof v === "string");
    for (const [key, value] of entries) {
      await db.execute({
        sql: `INSERT INTO settings (key, value) VALUES (?, ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        args: [key, value],
      });
    }
    return this.getAll();
  },
};
