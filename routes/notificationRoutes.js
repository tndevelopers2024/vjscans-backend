import express from "express";
import {
  getUserNotifications,
  markAsRead,
  deleteNotification,
} from "../controllers/notificationController.js";
import { protect } from "../middleware/authMiddleware.js"; // assuming you have auth middleware

const router = express.Router();

// Get notifications for logged-in user
router.get("/", protect, getUserNotifications);

// Mark a notification as read
router.put("/:id/read", protect, markAsRead);

// Delete a notification
router.delete("/:id", protect, deleteNotification);

export default router;
