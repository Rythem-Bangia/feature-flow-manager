import Papa from "papaparse";
import { defaultStatusFor, BUG_STATUS, BUG_STATUS_KEYS, STATUS, STATUS_KEYS, PRIORITY, TYPE_KEYS } from "../theme.js";

// ------- JSON export -------

export function downloadJson(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildExport({ flows, workspace }) {
  return {
    schema: "flowspace.v1",
    exportedAt: new Date().toISOString(),
    workspace,
    flows: flows.map((f) => ({
      id: f.id,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
      type: f.type || "feature",
      status: f.status,
      priority: f.priority || "medium",
      title: f.title || "",
      description: f.description || "",
      notes: f.notes || "",
      tags: f.tags || [],
      linkIds: (f.links || []).map((l) => l.id),
      recordings: (f.recordings || []).map((r) => ({
        id: r.id,
        label: r.label || "",
        recordedAt: r.recordedAt,
        durationMs: r.durationMs,
        stepCount: r.stepCount,
        sizeBytes: r.sizeBytes,
        bitrateKbps: r.bitrateKbps,
        hasAudio: !!r.hasAudio,
      })),
    })),
  };
}

// ------- CSV import (bugs) -------
//
// Accepts a CSV with at least a `title` column. Optional columns:
//   description, notes, tags, status, priority, type
//
// `tags` may be either a comma-separated string in a single column or a
// pipe-separated list; we normalise both. Unknown statuses fall back to the
// type's default so the import never fails on a typo.

const ALL_STATUS_KEYS = new Set([...STATUS_KEYS, ...BUG_STATUS_KEYS]);
const STATUS_LABEL_INDEX = (() => {
  const idx = new Map();
  for (const [k, v] of Object.entries(STATUS)) idx.set(v.label.toLowerCase(), k);
  for (const [k, v] of Object.entries(BUG_STATUS)) idx.set(v.label.toLowerCase(), k);
  // Common synonyms.
  idx.set("open", "todo");
  idx.set("new", "todo");
  idx.set("in progress", "in_progress");
  idx.set("in-progress", "in_progress");
  idx.set("wip", "in_progress");
  idx.set("closed", "close");
  idx.set("resolved", "close");
  idx.set("fixed", "close");
  return idx;
})();

function normaliseStatus(raw, type) {
  const fallback = defaultStatusFor(type);
  if (!raw) return fallback;
  const clean = String(raw).trim();
  if (!clean) return fallback;
  if (ALL_STATUS_KEYS.has(clean)) return clean;
  const lower = clean.toLowerCase().replace(/\s+/g, " ");
  const snake = lower.replace(/[\s/-]+/g, "_");
  if (ALL_STATUS_KEYS.has(snake)) return snake;
  if (STATUS_LABEL_INDEX.has(lower)) return STATUS_LABEL_INDEX.get(lower);
  return fallback;
}

function normalisePriority(raw) {
  if (!raw) return "medium";
  const lower = String(raw).trim().toLowerCase();
  if (PRIORITY[lower]) return lower;
  // Match labels too.
  for (const [k, v] of Object.entries(PRIORITY)) {
    if (v.label.toLowerCase() === lower) return k;
  }
  if (["critical", "blocker", "p0", "p1"].includes(lower)) return "high";
  if (["minor", "low", "trivial", "p4"].includes(lower)) return "low";
  return "medium";
}

function normaliseType(raw) {
  if (!raw) return "bug";
  const lower = String(raw).trim().toLowerCase();
  if (TYPE_KEYS.includes(lower)) return lower;
  if (["issue", "defect"].includes(lower)) return "bug";
  if (["story", "feat"].includes(lower)) return "feature";
  return "bug";
}

function normaliseTags(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((t) => String(t).trim()).filter(Boolean);
  return String(raw)
    .split(/[,|;]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function parseBugsCsv(text, { defaultType = "bug" } = {}) {
  const parsed = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    // Force comma so Papa doesn't emit a "couldn't auto-detect delimiter"
    // warning when a CSV happens to start with a single-column row like
    // just "title\n...". We never want CSV ambiguity to surface as a
    // user-visible error.
    delimiter: ",",
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  const rows = [];
  const errors = [];

  for (const [i, row] of parsed.data.entries()) {
    const title = (row.title || row.summary || row.name || "").trim();
    if (!title) {
      errors.push({ line: i + 2, reason: "missing title" });
      continue;
    }
    const type = normaliseType(row.type || row.kind || defaultType);
    rows.push({
      title,
      type,
      status: normaliseStatus(row.status || row.state, type),
      priority: normalisePriority(row.priority || row.severity),
      description: (row.description || "").trim(),
      notes: (row.notes || row.steps || "").trim(),
      tags: normaliseTags(row.tags || row.labels || row.tag),
    });
  }

  for (const err of parsed.errors || []) {
    errors.push({ line: (err.row ?? -1) + 2, reason: err.message });
  }

  return { rows, errors };
}
