import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import Sample from "../models/Sample.js";
import Visit from "../models/Visit.js";
import AuditLog from "../models/AuditLog.js";

// @desc Record sample collection
// @route POST /api/samples
export const createSample = asyncHandler(async (req, res, next) => {
  const { visitId, sampleType, collectedBy, remarks } = req.body;
  const visit = await Visit.findById(visitId);
  if (!visit) return next(new ErrorResponse("Visit not found", 404));

  const sampleId = "SAMP-" + Date.now();

  const sample = await Sample.create({
    sampleId,
    visitId,
    sampleType,
    collectedBy,
    remarks,
    collectedAt: new Date(),
    status: "Collected"
  });

  visit.status = "Collected";
  await visit.save();

  await AuditLog.create({
    entityType: "Sample",
    entityId: sample._id,
    action: "Collected",
    performedBy: collectedBy
  });

  res.status(201).json({ success: true, data: sample });
});

// @desc Update sample status
// @route PATCH /api/samples/:id/status
export const updateSampleStatus = asyncHandler(async (req, res, next) => {
  const { status } = req.body;
  const sample = await Sample.findById(req.params.id);
  if (!sample) return next(new ErrorResponse("Sample not found", 404));

  sample.status = status;
  await sample.save();

  await AuditLog.create({
    entityType: "Sample",
    entityId: sample._id,
    action: `Status updated to ${status}`,
    performedBy: req.user?.id || "System"
  });

  res.json({ success: true, data: sample });
});
