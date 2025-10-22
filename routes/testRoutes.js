const express = require("express");
const router = express.Router();
const {
  createTest,
  getAllTests,
  getTestById,
  updateTest,
  deleteTest,
} = require("../controllers/testController");

// CRUD routes
router.route("/").get(getAllTests).post(createTest);
router.route("/:id").get(getTestById).put(updateTest).delete(deleteTest);

module.exports = router;
