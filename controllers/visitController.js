import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import Visit from "../models/Visit.js";
import Patient from "../models/Patient.js";
import AuditLog from "../models/AuditLog.js";

// @desc Create visit/order
// @route POST /api/visits
export const createVisit = asyncHandler(async (req, res, next) => {
  const { patientId, testsOrdered, totalAmount, amountPaid, paymentMode } = req.body;

  const patient = await Patient.findById(patientId);
  if (!patient) return next(new ErrorResponse("Patient not found", 404));

  const visitId = "VIS-" + Date.now();

  const visit = await Visit.create({
    visitId,
    patientId,
    testsOrdered,
    totalAmount,
    amountPaid,
    paymentMode,
  });

  await AuditLog.create({
    entityType: "Visit",
    entityId: visit._id,
    action: "Created",
    performedBy: req.user?.id || "System"
  });

  res.status(201).json({ success: true, data: visit });
});

// @desc Update visit status
// @route PATCH /api/visits/:id/status
export const updateVisitStatus = asyncHandler(async (req, res, next) => {
  const visit = await Visit.findById(req.params.id);
  if (!visit) return next(new ErrorResponse("Visit not found", 404));

  visit.status = req.body.status;
  await visit.save();

  await AuditLog.create({
    entityType: "Visit",
    entityId: visit._id,
    action: `Status updated to ${visit.status}`,
    performedBy: req.user?.id || "System"
  });

  res.json({ success: true, data: visit });
});
