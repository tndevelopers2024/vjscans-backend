import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import Report from "../models/Report.js";
import Sample from "../models/Sample.js";
import AuditLog from "../models/AuditLog.js";
import Patient from "../models/Patient.js"; 
import sendEmail from "../utils/sendEmail.js";
import crypto from "crypto";
import fs from "fs";
import path from "path";

// @desc Upload report
// @route POST /api/reports/:sampleId/upload
export const uploadReport = asyncHandler(async (req, res, next) => {
  const { reportFileUrl, uploadedBy, deliveredVia } = req.body;
  const sample = await Sample.findById(req.params.sampleId);
  if (!sample) return next(new ErrorResponse("Sample not found", 404));

  const secureLinkToken = crypto.randomBytes(16).toString("hex");

  const report = await Report.create({
    sampleId: sample._id,
    reportFileUrl,
    uploadedBy,
    deliveredVia,
    reportDate: new Date(),
    secureLinkToken,
    linkExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  // Optional: send notification
  // await sendEmail({ ... })

  await AuditLog.create({
    entityType: "Report",
    entityId: report._id,
    action: "Report uploaded",
    performedBy: uploadedBy
  });

  res.status(201).json({ success: true, data: report });
});

// ======================================
// ✅ Upload Report by Patient & Visit ID
// @route POST /api/reports/:patientId/visits/:visitId/upload
// ======================================
export const uploadReportByVisit = asyncHandler(async (req, res, next) => {
  const { patientId, visitId } = req.params;
  const uploadedBy = req.user?.name || "Technician";

  // 🧩 Handle file upload
  const reportFile = req.files?.reportFile || req.files?.file;
  if (!reportFile) {
    console.log("Received files:", req.files);
    return next(new ErrorResponse("No report file uploaded", 400));
  }

  // ✅ Ensure folder exists
  const uploadDir = path.join("uploads", "reportfiles");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const fileName = `${visitId}_${Date.now()}_${reportFile.name}`;
  const uploadPath = path.join(uploadDir, fileName);

  // Move uploaded file
  await reportFile.mv(uploadPath);

  // ✅ Find patient and visit
  const patient = await Patient.findById(patientId);
  if (!patient) return next(new ErrorResponse("Patient not found", 404));

  const visit = patient.visits.find((v) => v.visitId === visitId);
  if (!visit) return next(new ErrorResponse("Visit not found", 404));

  // ✅ Generate secure download token
  const secureLinkToken = crypto.randomBytes(16).toString("hex");

  // ✅ Create report record
  const report = await Report.create({
    patientId: patient._id,
    visitId,
    reportFileUrl: `/uploads/reportfiles/${fileName}`,
    uploadedBy,
    reportDate: new Date(),
    secureLinkToken,
    linkExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
  });

  // ✅ Update visit info in Patient
  visit.status = "Completed";
  visit.reportFileUrl = `/uploads/reportfiles/${fileName}`;
  visit.reportDate = new Date();
  await patient.save();

  // ✅ Log in Audit Trail
  await AuditLog.create({
    entityType: "Report",
    entityId: report._id,
    action: "Report uploaded",
    performedBy: uploadedBy,
  });

  res.status(201).json({
    success: true,
    message: "Report uploaded successfully",
    data: report,
  });
});


// ======================================
// ✅ Get report by secure token
// @route GET /api/reports/token/:token
// ======================================
export const getReportByToken = asyncHandler(async (req, res, next) => {
  const report = await Report.findOne({
    secureLinkToken: req.params.token,
    linkExpiresAt: { $gt: Date.now() },
  });

  if (!report) return next(new ErrorResponse("Invalid or expired link", 400));
  res.json({ success: true, data: report });
});
