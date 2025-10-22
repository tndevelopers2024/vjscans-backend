import express from "express";
import {
  createTest,
  getAllTests,
  getTestById,
  updateTest,
  deleteTest,
} from "../controllers/testController.js";

const router = express.Router();

router.route("/").get(getAllTests).post(createTest);
router.route("/:id").get(getTestById).put(updateTest).delete(deleteTest);

export default router;
