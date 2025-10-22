const express = require("express");
const {
  createVisit,
  updateVisitStatus,
} = require("../controllers/visitController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("Receptionist", "Admin"), createVisit);
router.patch("/:id/status", protect, authorize("Receptionist", "Admin", "Technician"), updateVisitStatus);

module.exports = router;
