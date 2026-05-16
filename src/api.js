// Thin fetch wrapper around the Flow Space backend. All calls go through
// `/api/...`; Vite proxies that to the Express server in dev.
const BASE = "/api";

async function jsonOrThrow(res) {
  if (res.ok) return res.status === 204 ? null : res.json();
  let msg = `Request failed (${res.status})`;
  try {
    const body = await res.json();
    if (body?.error) msg = body.error;
  } catch {}
  throw new Error(msg);
}

export const api = {
  async health() {
    const res = await fetch(`${BASE}/health`);
    return jsonOrThrow(res);
  },

  async listFlows() {
    const res = await fetch(`${BASE}/flows`);
    const { flows } = await jsonOrThrow(res);
    return flows;
  },

  async createFlow(flow) {
    const res = await fetch(`${BASE}/flows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(flow),
    });
    const { flow: created } = await jsonOrThrow(res);
    return created;
  },

  async updateFlow(id, patch) {
    const res = await fetch(`${BASE}/flows/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const { flow } = await jsonOrThrow(res);
    return flow;
  },

  async deleteFlow(id) {
    const res = await fetch(`${BASE}/flows/${id}`, { method: "DELETE" });
    return jsonOrThrow(res);
  },

  async linkFlows(fromId, targetId) {
    const res = await fetch(`${BASE}/flows/${fromId}/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetId }),
    });
    return jsonOrThrow(res);
  },

  async unlinkFlows(fromId, targetId) {
    const res = await fetch(`${BASE}/flows/${fromId}/links/${targetId}`, { method: "DELETE" });
    return jsonOrThrow(res);
  },

  async uploadRecording(flowId, blob, meta) {
    const fd = new FormData();
    fd.append("video", blob, `${flowId}.webm`);
    fd.append("recordedAt",        String(meta.recordedAt ?? Date.now()));
    fd.append("durationMs",        String(meta.durationMs ?? 0));
    fd.append("stepCount",         String(meta.stepCount ?? 0));
    fd.append("hasAudio",          meta.hasAudio ? "true" : "false");
    fd.append("bitrateKbps",       String(meta.bitrateKbps ?? 0));
    fd.append("originalSizeBytes", String(meta.originalSizeBytes ?? blob.size));
    fd.append("label",             meta.label || "");
    fd.append("steps",             JSON.stringify(meta.steps || []));
    if (meta.posterDataUrl) fd.append("posterDataUrl", meta.posterDataUrl);
    const res = await fetch(`${BASE}/recordings/flow/${flowId}`, {
      method: "POST",
      body: fd,
    });
    const { recording } = await jsonOrThrow(res);
    return recording;
  },

  async updateRecording(id, patch) {
    const res = await fetch(`${BASE}/recordings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const { recording } = await jsonOrThrow(res);
    return recording;
  },

  async deleteRecording(id) {
    const res = await fetch(`${BASE}/recordings/${id}`, { method: "DELETE" });
    return jsonOrThrow(res);
  },

  videoUrl(recordingId) {
    return `${BASE}/recordings/${recordingId}/video`;
  },

  async getSettings() {
    const res = await fetch(`${BASE}/settings`);
    const { settings } = await jsonOrThrow(res);
    return settings;
  },

  async updateSettings(patch) {
    const res = await fetch(`${BASE}/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const { settings } = await jsonOrThrow(res);
    return settings;
  },
};
