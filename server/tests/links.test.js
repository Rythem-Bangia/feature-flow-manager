import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import { db, ready } from "../db.js";

const app = createApp({ logger: false });

beforeEach(async () => {
  await ready;
  await db.execute("DELETE FROM flow_links");
  await db.execute("DELETE FROM recordings");
  await db.execute("DELETE FROM flows");
});

describe("flow links", () => {
  it("links a feature to a bug bidirectionally", async () => {
    const feat = await request(app).post("/api/flows").send({ title: "Login", type: "feature" });
    const bug = await request(app).post("/api/flows").send({ title: "Crash", type: "bug" });
    const featId = feat.body.flow.id;
    const bugId = bug.body.flow.id;

    const linked = await request(app)
      .post(`/api/flows/${featId}/links`)
      .send({ targetId: bugId })
      .expect(200);

    expect(linked.body.source.links).toHaveLength(1);
    expect(linked.body.source.links[0].id).toBe(bugId);
    expect(linked.body.target.links).toHaveLength(1);
    expect(linked.body.target.links[0].id).toBe(featId);

    const list = await request(app).get("/api/flows").expect(200);
    const f = list.body.flows.find((x) => x.id === featId);
    const b = list.body.flows.find((x) => x.id === bugId);
    expect(f.links.map((l) => l.id)).toContain(bugId);
    expect(b.links.map((l) => l.id)).toContain(featId);
  });

  it("rejects self-link", async () => {
    const { body } = await request(app).post("/api/flows").send({ title: "Solo" });
    const res = await request(app)
      .post(`/api/flows/${body.flow.id}/links`)
      .send({ targetId: body.flow.id });
    expect(res.status).toBe(400);
  });

  it("unlinks and clears both sides", async () => {
    const a = (await request(app).post("/api/flows").send({ title: "A", type: "test" })).body.flow;
    const b = (await request(app).post("/api/flows").send({ title: "B", type: "feature" })).body.flow;
    await request(app).post(`/api/flows/${a.id}/links`).send({ targetId: b.id });

    const un = await request(app).delete(`/api/flows/${a.id}/links/${b.id}`).expect(200);
    expect(un.body.source.links).toEqual([]);
    expect(un.body.target.links).toEqual([]);
  });
});
