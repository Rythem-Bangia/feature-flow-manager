import { Router } from "express";
import { FlowsRepo } from "../db.js";
import { getStorage } from "../storage.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const flows = await FlowsRepo.list();
    res.json({ flows });
  } catch (e) { next(e); }
});

router.post("/", async (req, res, next) => {
  try {
    const body = req.body || {};
    const flow = await FlowsRepo.insert({
      title: body.title || "",
      description: body.description || "",
      notes: body.notes || "",
      tags: Array.isArray(body.tags) ? body.tags : [],
      status: body.status || "idea",
      priority: body.priority || "medium",
      type: body.type || "feature",
    });
    res.status(201).json({ flow });
  } catch (e) { next(e); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const flow = await FlowsRepo.update(req.params.id, req.body || {});
    if (!flow) return res.status(404).json({ error: "Flow not found" });
    res.json({ flow });
  } catch (e) { next(e); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const removed = await FlowsRepo.remove(req.params.id);
    const storage = await getStorage();
    for (const rec of removed) {
      await storage.remove({ filename: rec.filename, blobUrl: rec.blobUrl });
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
