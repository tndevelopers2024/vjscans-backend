const express = require("express");
const {
  uploadReport,
  uploadReportByVisit,
  getReportByToken,
} = require("../controllers/reportController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/:sampleId/upload", protect, authorize("Pathologist",'Technician', "Admin"), uploadReport);
router.post("/:patientId/visits/:visitId/upload", protect, authorize("Pathologist",'Technician', "Admin"), uploadReportByVisit);
router.get("/token/:token", getReportByToken);

module.exports = router;
