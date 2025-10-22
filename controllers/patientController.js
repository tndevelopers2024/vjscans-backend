import Patient from "../models/Patient.js";
import Test from "../models/Test.js";
import Package from "../models/Package.js";
import Report from "../models/Report.js";
import ErrorResponse from "../utils/errorResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const generateVisitId = () => "VIS" + Date.now().toString().slice(-6);
const generatePatientId = () => "PAT" + Date.now().toString().slice(-6);

/* 
  📍 POST /api/patients/book
  @desc Add or update patient visit (Online or Offline)
*/
export const bookVisit = asyncHandler(async (req, res, next) => {
  const {
    patientId,
    fullName,
    mobile,
    email,
    gender,
    age,
    address,
    city,
    state,
    pincode,
    tests,
    packages,
    discount,
    bookingType, // 'Online' or 'Offline'
    bookedBy,
  } = req.body;

  let totalTestPrice = 0;
  let totalPackagePrice = 0;

  if (tests?.length) {
    const testDocs = await Test.find({ _id: { $in: tests } });
    totalTestPrice = testDocs.reduce((sum, t) => sum + t.price, 0);
  }

  if (packages?.length) {
    const packageDocs = await Package.find({ _id: { $in: packages } });
    totalPackagePrice = packageDocs.reduce((sum, p) => sum + p.finalPrice, 0);
  }

  const totalAmount = totalTestPrice + totalPackagePrice;
  const finalAmount = totalAmount - (totalAmount * (discount || 0)) / 100;

  let patient = patientId
    ? await Patient.findById(patientId)
    : await Patient.findOne({ mobile });

  if (!patient) {
    patient = await Patient.create({
      patientId: generatePatientId(),
      fullName,
      gender,
      age,
      mobile,
      email,
      address,
      city,
      state,
      pincode,
      visits: [],
    });
  }

  const newVisit = {
    visitId: generateVisitId(),
    bookingType,
    bookedBy: bookedBy || (bookingType === "Online" ? "Patient" : "Receptionist"),
    bookedOnline: bookingType === "Online",
    tests,
    packages,
    totalAmount,
    discount: discount || 0,
    finalAmount,
    status: "Pending Collection",
  };

  patient.visits.push(newVisit);
  await patient.save();

  res.status(201).json({
    success: true,
    message: `${bookingType} booking created successfully`,
    data: newVisit,
  });
});

/* 
  📍 GET /api/patients
  @desc Get all patients with their visits
*/
export const getAllPatients = asyncHandler(async (req, res) => {
  const patients = await Patient.find()
    .sort({ createdAt: -1 })
    .populate("visits.tests", "name price sampleType")
    .populate({
      path: "visits.packages",
      populate: { path: "tests", select: "name price" },
    });

  res.status(200).json({
    success: true,
    count: patients.length,
    data: patients,
  });
});

/* 
  📍 GET /api/patients/:id
  @desc Get single patient by ID + reports
*/
export const getPatientById = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.id)
    .populate("visits.tests", "name price sampleType")
    .populate({
      path: "visits.packages",
      populate: { path: "tests", select: "name price" },
    });

  if (!patient) return next(new ErrorResponse("Patient not found", 404));

  // ✅ Fetch all reports for this patient
  const reports = await Report.find({ patientId: patient._id }).lean();

  // ✅ Merge report info into visit data
  const visitsWithReports = patient.visits.map((visit) => {
    const visitReport = reports.find((r) => r.visitId === visit.visitId);
    return {
      ...visit.toObject(),
      reportFileUrl: visitReport?.reportFileUrl || null,
      reportDate: visitReport?.reportDate || null,
      uploadedBy: visitReport?.uploadedBy || null,
      deliveredVia: visitReport?.deliveredVia || null,
      secureLinkToken: visitReport?.secureLinkToken || null,
    };
  });

  res.status(200).json({
    success: true,
    data: {
      ...patient.toObject(),
      visits: visitsWithReports,
    },
  });
});

/* 
  📍 GET /api/patients/:patientId/visits
  @desc Get all visits for a patient
*/
export const getPatientVisits = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.patientId)
    .populate("visits.tests", "name price sampleType")
    .populate({
      path: "visits.packages",
      populate: { path: "tests", select: "name price sampleType" },
    });

  if (!patient) return next(new ErrorResponse("Patient not found", 404));

  res.status(200).json({ success: true, data: patient.visits });
});

/* 
  📍 GET /api/patients/:patientId/visits/:visitId
  @desc Get details of a specific visit
*/
export const getVisitDetails = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.patientId)
    .populate("visits.tests", "name price sampleType")
    .populate({
      path: "visits.packages",
      populate: { path: "tests", select: "name price sampleType" },
    });

  if (!patient) return next(new ErrorResponse("Patient not found", 404));

  const visit = patient.visits.find((v) => v.visitId === req.params.visitId);
  if (!visit) return next(new ErrorResponse("Visit not found", 404));

  res.status(200).json({ success: true, data: visit });
});

/* 
  📍 PATCH /api/patients/:patientId/visits/:visitId/status
  @desc Update visit status (Collected, Processing, Report Ready, etc.)
*/
export const updateVisitStatus = asyncHandler(async (req, res, next) => {
  const { status, remarks, paymentMode, amountPaid } = req.body;

  const patient = await Patient.findById(req.params.patientId);
  if (!patient) return next(new ErrorResponse("Patient not found", 404));

  const visit = patient.visits.find((v) => v.visitId === req.params.visitId);
  if (!visit) return next(new ErrorResponse("Visit not found", 404));

  if (status) visit.status = status;
  if (remarks) visit.remarks = remarks;
  if (paymentMode) visit.paymentMode = paymentMode;
  if (amountPaid) visit.amountPaid = amountPaid;

  await patient.save();

  res.status(200).json({
    success: true,
    message: "Visit status updated successfully",
    data: visit,
  });
});

/* 
  📍 DELETE /api/patients/:id
  @desc Delete patient and all visits
*/
export const deletePatient = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) return next(new ErrorResponse("Patient not found", 404));

  await patient.deleteOne();

  res.status(200).json({
    success: true,
    message: "Patient deleted successfully",
  });
});

/* 
  📍 DELETE /api/patients/:patientId/visits/:visitId
  @desc Delete specific visit
*/
export const deleteVisit = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findById(req.params.patientId);
  if (!patient) return next(new ErrorResponse("Patient not found", 404));

  const visitIndex = patient.visits.findIndex(
    (v) => v.visitId === req.params.visitId
  );
  if (visitIndex === -1) return next(new ErrorResponse("Visit not found", 404));

  patient.visits.splice(visitIndex, 1);
  await patient.save();

  res.status(200).json({
    success: true,
    message: "Visit deleted successfully",
  });
});
