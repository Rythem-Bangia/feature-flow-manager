import { Router } from "express";
import { SettingsRepo } from "../db.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const settings = await SettingsRepo.getAll();
    res.json({ settings });
  } catch (e) { next(e); }
});

router.patch("/", async (req, res, next) => {
  try {
    const settings = await SettingsRepo.patch(req.body || {});
    res.json({ settings });
  } catch (e) { next(e); }
});

export default router;
