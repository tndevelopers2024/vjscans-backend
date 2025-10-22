import express from "express";
import { createVisit, updateVisitStatus } from "../controllers/visitController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("Receptionist", "Admin"), createVisit);
router.patch("/:id/status", protect, authorize("Receptionist", "Admin", "Technician"), updateVisitStatus);

export default router;
