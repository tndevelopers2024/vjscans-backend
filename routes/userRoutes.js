const express = require("express");
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getUserHours,
  getUserDetailsById,
} = require("../controllers/userController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router
  .route("/")
  .get(protect, authorize("Admin"), getUsers)
  .post(protect, authorize("Admin"), createUser);

router
  .route("/:id")
  .get(protect, authorize("Admin"), getUser)
  .put(protect, authorize("Admin"), updateUser)
  .delete(protect, authorize("Admin"), deleteUser);

router.get("/:id/hours", protect, getUserHours);
router.get("/:id/details", protect, getUserDetailsById);

module.exports = router;
