import Package from "../models/Package.js";
import Test from "../models/Test.js";
import ErrorResponse from "../utils/errorResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// @desc    Create a Package
// @route   POST /api/packages
export const createPackage = asyncHandler(async (req, res, next) => {
  const { name, description, tests, discount } = req.body;

  // Get all test prices
  const testDocs = await Test.find({ _id: { $in: tests } });
  if (testDocs.length === 0)
    return next(new ErrorResponse("No valid tests found", 400));

  const totalPrice = testDocs.reduce((sum, t) => sum + t.price, 0);
  const finalPrice = totalPrice - (totalPrice * (discount || 0)) / 100;

  const pkg = await Package.create({
    name,
    description,
    tests,
    totalPrice,
    discount,
    finalPrice,
  });

  res.status(201).json({ success: true, data: pkg });
});

// @desc    Get all packages
// @route   GET /api/packages
export const getAllPackages = asyncHandler(async (req, res) => {
  const packages = await Package.find().populate("tests", "name price sampleType");
  res.status(200).json({
    success: true,
    count: packages.length,
    data: packages,
  });
});

// @desc    Get single package
// @route   GET /api/packages/:id
export const getPackageById = asyncHandler(async (req, res, next) => {
  const pkg = await Package.findById(req.params.id).populate("tests", "name price sampleType");
  if (!pkg) return next(new ErrorResponse("Package not found", 404));

  res.status(200).json({ success: true, data: pkg });
});

// @desc    Update package
// @route   PUT /api/packages/:id
export const updatePackage = asyncHandler(async (req, res, next) => {
  const pkg = await Package.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!pkg) return next(new ErrorResponse("Package not found", 404));

  res.status(200).json({ success: true, data: pkg });
});

// @desc    Delete package
// @route   DELETE /api/packages/:id
export const deletePackage = asyncHandler(async (req, res, next) => {
  const pkg = await Package.findByIdAndDelete(req.params.id);
  if (!pkg) return next(new ErrorResponse("Package not found", 404));

  res.status(200).json({ success: true, message: "Package deleted" });
});
