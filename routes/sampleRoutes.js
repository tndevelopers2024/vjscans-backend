const express = require("express");
const {
  createSample,
  updateSampleStatus,
} = require("../controllers/sampleController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("Technician", "Admin"), createSample);
router.patch("/:id/status", protect, authorize("Technician", "Admin"), updateSampleStatus);

module.exports = router;
