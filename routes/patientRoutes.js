import express from "express";
import {
  bookVisit,
  getAllPatients,
  getPatientById,
  getPatientVisits,
  getVisitDetails,
  updateVisitStatus,
  deletePatient,
  deleteVisit,
} from "../controllers/patientController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// 🧍 PATIENT ROUTES
router.get("/", protect, authorize("Admin", "Technician", "Receptionist", "Pathologist"), getAllPatients);
router.get("/:id", protect, authorize("Admin", "Technician", "Receptionist", "Pathologist"), getPatientById);
router.delete("/:id", protect, authorize("Admin"), deletePatient);

// 🧾 VISIT ROUTES
router.post("/book", bookVisit);
router.get("/:patientId/visits", protect, authorize("Admin", "Receptionist", "Technician", "Pathologist"), getPatientVisits);
router.get("/:patientId/visits/:visitId", protect, authorize("Admin", "Receptionist", "Technician", "Pathologist"), getVisitDetails);
router.patch("/:patientId/visits/:visitId/status", protect, authorize("Admin", "Receptionist", "Technician", "Pathologist"), updateVisitStatus);
router.delete("/:patientId/visits/:visitId", protect, authorize("Admin"), deleteVisit);

export default router;
