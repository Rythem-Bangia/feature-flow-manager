import { Router } from "express";
import { FlowsRepo, LinksRepo } from "../db.js";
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

// Link two flows (feature ↔ bug ↔ test). Stores both directions so either
// side can query its related items without extra joins.
router.post("/:id/links", async (req, res, next) => {
  try {
    const targetId = req.body?.targetId;
    if (!targetId) return res.status(400).json({ error: "targetId is required" });
    if (targetId === req.params.id) return res.status(400).json({ error: "Cannot link a flow to itself" });
    await LinksRepo.link(req.params.id, targetId);
    const [source, target] = await Promise.all([
      FlowsRepo.get(req.params.id),
      FlowsRepo.get(targetId),
    ]);
    res.json({ source, target });
  } catch (e) {
    if (e.message === "Flow not found") return res.status(404).json({ error: e.message });
    next(e);
  }
});

router.delete("/:id/links/:targetId", async (req, res, next) => {
  try {
    await LinksRepo.unlink(req.params.id, req.params.targetId);
    const [source, target] = await Promise.all([
      FlowsRepo.get(req.params.id),
      FlowsRepo.get(req.params.targetId),
    ]);
    if (!source) return res.status(404).json({ error: "Flow not found" });
    res.json({ source, target: target || null });
  } catch (e) { next(e); }
});

export default router;
