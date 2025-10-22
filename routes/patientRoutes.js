const express = require("express");
const router = express.Router();
const {
  bookVisit,
  getAllPatients,
  getPatientById,
  getPatientVisits,
  getVisitDetails,
  updateVisitStatus,
  deletePatient,
  deleteVisit,
} = require("../controllers/patientController");

const { protect, authorize } = require("../middleware/authMiddleware"); // optional if you have auth middleware

// =======================
// 🧍 PATIENT ROUTES
// =======================

// 🔹 Get all patients (Admin / Receptionist)
router.get("/", protect, authorize("admin", "Technician","Receptionist", "Pathologist"), getAllPatients);

// 🔹 Get one patient (with all visits)
router.get("/:id", protect, authorize("admin", "Technician","Receptionist", "Pathologist"), getPatientById);

// 🔹 Delete a patient
router.delete("/:id", protect, authorize("admin"), deletePatient);

// =======================
// 🧾 VISIT ROUTES
// =======================

// 🔹 Book a new visit (Online or Offline)
router.post("/book", bookVisit); // open for public (for online booking form), you can protect if needed

// 🔹 Get all visits for a single patient
router.get(
  "/:patientId/visits",
  protect,
  authorize("admin", "Receptionist", "Technician", "Pathologist"),
  getPatientVisits
);

// 🔹 Get details of one specific visit
router.get(
  "/:patientId/visits/:visitId",
  protect,
  authorize("admin", "Receptionist", "Technician", "Pathologist"),
  getVisitDetails
);

// 🔹 Update visit status (Collected / Processing / Report Ready)
router.patch(
  "/:patientId/visits/:visitId/status",
  protect,
  authorize("admin", "receptionist", "technician", "pathologist"),
  updateVisitStatus
);

// 🔹 Delete a specific visit
router.delete(
  "/:patientId/visits/:visitId",
  protect,
  authorize("admin"),
  deleteVisit
);

module.exports = router;
