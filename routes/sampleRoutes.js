import express from "express";
import { createSample, updateSampleStatus } from "../controllers/sampleController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("Technician", "Admin"), createSample);
router.patch("/:id/status", protect, authorize("Technician", "Admin"), updateSampleStatus);

export default router;
