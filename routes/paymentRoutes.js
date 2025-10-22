import express from "express";
import {
  createOrder,
  verifyPayment,
  getUserPayments,
  createPurchaseOrder,
  updateAdminPaymentStatus,
  payOnly,
} from "../controllers/paymentController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/order", protect, createOrder);
router.post("/pay-only", protect, payOnly);
router.patch("/update-admin-status", protect, authorize("Admin"), updateAdminPaymentStatus);
router.post("/verify", protect, verifyPayment);
router.get("/history", protect, getUserPayments);
router.post("/purchase-order", protect, createPurchaseOrder);

export default router;
