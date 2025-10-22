const express = require("express");
const { updateProcessing } = require("../controllers/processingController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.patch("/:sampleId", protect, authorize("Pathologist", "Admin", "Technician"), updateProcessing);

module.exports = router;
