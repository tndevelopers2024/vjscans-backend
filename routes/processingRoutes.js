import express from "express";
import { updateProcessing } from "../controllers/processingController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.patch("/:sampleId", protect, authorize("Pathologist", "Admin", "Technician"), updateProcessing);

export default router;
