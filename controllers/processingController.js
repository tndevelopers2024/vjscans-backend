import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import Processing from "../models/Processing.js";
import Sample from "../models/Sample.js";
import AuditLog from "../models/AuditLog.js";

// @desc Update processing info
// @route PATCH /api/processing/:sampleId
export const updateProcessing = asyncHandler(async (req, res, next) => {
  const { processingDateTime, processedBy, resultEntryDateTime, verifiedBy, reportStatus } = req.body;

  const sample = await Sample.findById(req.params.sampleId);
  if (!sample) return next(new ErrorResponse("Sample not found", 404));

  const record = await Processing.findOneAndUpdate(
    { sampleId: sample._id },
    { processingDateTime, processedBy, resultEntryDateTime, verifiedBy, reportStatus },
    { new: true, upsert: true }
  );

  await AuditLog.create({
    entityType: "Processing",
    entityId: sample._id,
    action: `Updated status to ${reportStatus}`,
    performedBy: req.user?.id || "System"
  });

  res.json({ success: true, data: record });
});
