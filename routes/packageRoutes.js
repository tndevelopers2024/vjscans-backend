const express = require("express");
const router = express.Router();
const {
  createPackage,
  getAllPackages,
  getPackageById,
  updatePackage,
  deletePackage,
} = require("../controllers/packageController");

// CRUD routes
router.route("/").get(getAllPackages).post(createPackage);
router.route("/:id").get(getPackageById).put(updatePackage).delete(deletePackage);

module.exports = router;
