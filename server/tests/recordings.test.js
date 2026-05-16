import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import fs from "node:fs";
import path from "node:path";
import { createApp } from "../app.js";
import { db, ready } from "../db.js";
import { VIDEO_DIR } from "../storage.js";

const app = createApp({ logger: false });
const fakeWebm = Buffer.from("fake-webm-bytes-for-testing");

async function reset() {
  await ready;
  await db.execute("DELETE FROM recordings");
  await db.execute("DELETE FROM flows");
  await db.execute("DELETE FROM settings");
  for (const f of fs.readdirSync(VIDEO_DIR)) {
    try { fs.unlinkSync(path.join(VIDEO_DIR, f)); } catch {}
  }
}

async function newFlow(overrides = {}) {
  const { body } = await request(app).post("/api/flows").send({ title: "test", ...overrides });
  return body.flow;
}

beforeEach(reset);
afterAll(reset);

describe("recordings route", () => {
  it("uploads a recording, persists metadata, and writes the file to disk", async () => {
    const flow = await newFlow();
    const res = await request(app)
      .post(`/api/recordings/flow/${flow.id}`)
      .field("durationMs", "5000")
      .field("stepCount", "2")
      .field("hasAudio", "false")
      .field("bitrateKbps", "1000")
      .field("originalSizeBytes", String(fakeWebm.length))
      .field("steps", JSON.stringify([{ at: 1000, label: "Click x" }]))
      .field("posterDataUrl", "data:image/jpeg;base64,Zm9v")
      .attach("video", fakeWebm, { filename: "test.webm", contentType: "video/webm" });

    expect(res.status).toBe(201);
    expect(res.body.recording.flowId).toBe(flow.id);
    expect(res.body.recording.sizeBytes).toBe(fakeWebm.length);
    expect(res.body.recording.bitrateKbps).toBe(1000);
    expect(res.body.recording.posterDataUrl).toBe("data:image/jpeg;base64,Zm9v");

    const onDisk = path.join(VIDEO_DIR, res.body.recording.filename);
    expect(fs.existsSync(onDisk)).toBe(true);
    expect(fs.statSync(onDisk).size).toBe(fakeWebm.length);
  });

  it("enforces the 2-recordings-per-flow cap", async () => {
    const flow = await newFlow();
    for (let i = 0; i < 2; i++) {
      await request(app)
        .post(`/api/recordings/flow/${flow.id}`)
        .attach("video", fakeWebm, { filename: "v.webm", contentType: "video/webm" })
        .expect(201);
    }
    const overflow = await request(app)
      .post(`/api/recordings/flow/${flow.id}`)
      .attach("video", fakeWebm, { filename: "v.webm", contentType: "video/webm" });
    expect(overflow.status).toBe(409);
    expect(overflow.body.error).toMatch(/2 recordings/);
  });

  it("rejects upload to a non-existent flow with 404", async () => {
    const res = await request(app)
      .post("/api/recordings/flow/FL-NOPE")
      .attach("video", fakeWebm, { filename: "v.webm", contentType: "video/webm" });
    expect(res.status).toBe(404);
  });

  it("streams the video with HTTP 200 and supports Range", async () => {
    const flow = await newFlow();
    const up = await request(app)
      .post(`/api/recordings/flow/${flow.id}`)
      .attach("video", fakeWebm, { filename: "v.webm", contentType: "video/webm" })
      .expect(201);
    const id = up.body.recording.id;

    const full = await request(app).get(`/api/recordings/${id}/video`);
    expect(full.status).toBe(200);
    expect(full.headers["content-length"]).toBe(String(fakeWebm.length));
    expect(Buffer.from(full.body).equals(fakeWebm) || full.body.length === fakeWebm.length).toBe(true);

    const partial = await request(app)
      .get(`/api/recordings/${id}/video`)
      .set("Range", "bytes=0-4");
    expect(partial.status).toBe(206);
    expect(partial.headers["content-range"]).toBe(`bytes 0-4/${fakeWebm.length}`);
  });

  it("updates a recording's label and deletes the file when the recording is deleted", async () => {
    const flow = await newFlow();
    const up = await request(app)
      .post(`/api/recordings/flow/${flow.id}`)
      .attach("video", fakeWebm, { filename: "v.webm", contentType: "video/webm" })
      .expect(201);
    const id = up.body.recording.id;
    const filename = up.body.recording.filename;

    const labelled = await request(app).patch(`/api/recordings/${id}`).send({ label: "Take 1" });
    expect(labelled.body.recording.label).toBe("Take 1");

    await request(app).delete(`/api/recordings/${id}`).expect(200);
    expect(fs.existsSync(path.join(VIDEO_DIR, filename))).toBe(false);
  });

  it("cascade-deletes recordings + files when the parent flow is deleted", async () => {
    const flow = await newFlow();
    const up = await request(app)
      .post(`/api/recordings/flow/${flow.id}`)
      .attach("video", fakeWebm, { filename: "v.webm", contentType: "video/webm" })
      .expect(201);
    const filename = up.body.recording.filename;

    await request(app).delete(`/api/flows/${flow.id}`).expect(200);
    expect(fs.existsSync(path.join(VIDEO_DIR, filename))).toBe(false);
  });
});
