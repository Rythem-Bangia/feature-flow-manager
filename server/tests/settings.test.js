import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import { db, ready } from "../db.js";

const app = createApp({ logger: false });

beforeEach(async () => {
  await ready;
  await db.execute("DELETE FROM settings");
});

describe("settings route", () => {
  it("returns an empty object when no settings have been written", async () => {
    const res = await request(app).get("/api/settings").expect(200);
    expect(res.body.settings).toEqual({});
  });

  it("persists workspace name + subtitle via PATCH and survives a re-read", async () => {
    const patched = await request(app)
      .patch("/api/settings")
      .send({ workspaceName: "Acme QA", workspaceSubtitle: "q2" })
      .expect(200);
    expect(patched.body.settings).toEqual({ workspaceName: "Acme QA", workspaceSubtitle: "q2" });

    const re = await request(app).get("/api/settings").expect(200);
    expect(re.body.settings).toEqual({ workspaceName: "Acme QA", workspaceSubtitle: "q2" });
  });

  it("merges partial patches without clobbering existing keys", async () => {
    await request(app).patch("/api/settings").send({ workspaceName: "Initial" }).expect(200);
    const res = await request(app).patch("/api/settings").send({ workspaceSubtitle: "added" }).expect(200);
    expect(res.body.settings).toEqual({ workspaceName: "Initial", workspaceSubtitle: "added" });
  });
});
