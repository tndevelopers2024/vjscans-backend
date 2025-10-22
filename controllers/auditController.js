import asyncHandler from "../utils/asyncHandler.js";
import AuditLog from "../models/AuditLog.js";

// @desc Get all audit logs (admin only)
// @route GET /api/audit
export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(500);
  res.json({ success: true, data: logs });
});
