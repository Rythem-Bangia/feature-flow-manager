import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import fs from "node:fs";
import path from "node:path";
import { createApp } from "../app.js";
import { db, ready } from "../db.js";
import { VIDEO_DIR } from "../storage.js";

const app = createApp({ logger: false });

async function reset() {
  await ready;
  await db.execute("DELETE FROM recordings");
  await db.execute("DELETE FROM flows");
  await db.execute("DELETE FROM settings");
  for (const f of fs.readdirSync(VIDEO_DIR)) {
    try { fs.unlinkSync(path.join(VIDEO_DIR, f)); } catch {}
  }
}

beforeEach(reset);
afterAll(reset);

describe("flows route", () => {
  it("starts empty", async () => {
    const res = await request(app).get("/api/flows").expect(200);
    expect(res.body.flows).toEqual([]);
  });

  it("creates a flow with sensible defaults and a fresh id", async () => {
    const res = await request(app)
      .post("/api/flows")
      .send({ title: "Login bug" })
      .expect(201);
    expect(res.body.flow).toMatchObject({
      title: "Login bug",
      type: "feature",
      status: "idea",
      priority: "medium",
      tags: [],
      recordings: [],
    });
    expect(res.body.flow.id).toMatch(/^FL-/);
    expect(typeof res.body.flow.createdAt).toBe("number");
  });

  it("accepts bug type with bug-specific status", async () => {
    const { body } = await request(app)
      .post("/api/flows")
      .send({ title: "Crash", type: "bug", status: "in_dev", priority: "high" })
      .expect(201);
    expect(body.flow.type).toBe("bug");
    expect(body.flow.status).toBe("in_dev");
    expect(body.flow.priority).toBe("high");
  });

  it("PATCHes title and tags atomically", async () => {
    const create = await request(app).post("/api/flows").send({ title: "x" });
    const id = create.body.flow.id;

    const patched = await request(app)
      .patch(`/api/flows/${id}`)
      .send({ title: "renamed", tags: ["auth", "regression"] })
      .expect(200);
    expect(patched.body.flow.title).toBe("renamed");
    expect(patched.body.flow.tags).toEqual(["auth", "regression"]);
  });

  it("returns 404 when patching an unknown flow", async () => {
    const res = await request(app).patch("/api/flows/does-not-exist").send({ title: "x" });
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it("DELETEs a flow and reports ok", async () => {
    const { body } = await request(app).post("/api/flows").send({ title: "to-go" });
    await request(app).delete(`/api/flows/${body.flow.id}`).expect(200);
    const after = await request(app).get("/api/flows");
    expect(after.body.flows).toEqual([]);
  });
});
