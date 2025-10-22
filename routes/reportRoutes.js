import express from "express";
import {
  uploadReport,
  uploadReportByVisit,
  getReportByToken,
} from "../controllers/reportController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/:sampleId/upload", protect, authorize("Pathologist", "Technician", "Admin"), uploadReport);
router.post("/:patientId/visits/:visitId/upload", protect, authorize("Pathologist", "Technician", "Admin"), uploadReportByVisit);
router.get("/token/:token", getReportByToken);

export default router;
