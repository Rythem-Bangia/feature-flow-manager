import { describe, expect, it } from "vitest";
import { buildExport, parseBugsCsv } from "./exportImport.js";

describe("buildExport", () => {
  it("emits the v1 schema with flows and workspace included", () => {
    const out = buildExport({
      flows: [
        { id: "FL-1", createdAt: 1, type: "bug", status: "todo", title: "x", recordings: [
          { id: "r1", recordedAt: 1, durationMs: 1000, stepCount: 0, sizeBytes: 10, bitrateKbps: 1000, hasAudio: false, label: "" },
        ] },
      ],
      workspace: { workspaceName: "Acme" },
    });
    expect(out.schema).toBe("flowspace.v1");
    expect(out.workspace).toEqual({ workspaceName: "Acme" });
    expect(out.flows).toHaveLength(1);
    expect(out.flows[0].recordings[0]).toMatchObject({ id: "r1", durationMs: 1000 });
  });
});

describe("parseBugsCsv", () => {
  it("parses a minimal CSV with just a title column", () => {
    const csv = `title\nLogout crash\nLogin race`;
    const { rows, errors } = parseBugsCsv(csv);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ title: "Logout crash", type: "bug", status: "todo", priority: "medium" });
  });

  it("maps friendly status/priority synonyms and pipe-separated tags", () => {
    const csv = [
      `title,status,priority,tags,type`,
      `"Crash on logout","In dev","critical","auth|regression",bug`,
      `"Wizard step 3","open","minor","onboarding",story`,
    ].join("\n");
    const { rows } = parseBugsCsv(csv);
    expect(rows[0]).toMatchObject({
      type: "bug",
      status: "in_dev",
      priority: "high",
      tags: ["auth", "regression"],
    });
    // "story" → feature
    expect(rows[1].type).toBe("feature");
    expect(rows[1].tags).toEqual(["onboarding"]);
    expect(rows[1].priority).toBe("low");
  });

  it("skips rows with no title and records them in errors", () => {
    const csv = `title,description\n,no title here\n"Real flow","ok"`;
    const { rows, errors } = parseBugsCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("Real flow");
    expect(errors.length).toBeGreaterThanOrEqual(1);
    expect(errors[0].reason).toMatch(/missing title/i);
  });

  it("falls back to the default status when an unknown status is supplied", () => {
    const csv = `title,status\nFoo,total-mystery-status`;
    const { rows } = parseBugsCsv(csv);
    expect(rows[0].status).toBe("todo");
  });
});
