import Test from "../models/Test.js";
import ErrorResponse from "../utils/errorResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// @desc    Create Test
// @route   POST /api/tests
export const createTest = asyncHandler(async (req, res) => {
  const test = await Test.create(req.body);
  res.status(201).json({ success: true, data: test });
});

// @desc    Get all tests
// @route   GET /api/tests
export const getAllTests = asyncHandler(async (req, res) => {
  const tests = await Test.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: tests.length, data: tests });
});

// @desc    Get single test
// @route   GET /api/tests/:id
export const getTestById = asyncHandler(async (req, res, next) => {
  const test = await Test.findById(req.params.id);
  if (!test) return next(new ErrorResponse("Test not found", 404));
  res.status(200).json({ success: true, data: test });
});

// @desc    Update test
// @route   PUT /api/tests/:id
export const updateTest = asyncHandler(async (req, res, next) => {
  const test = await Test.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!test) return next(new ErrorResponse("Test not found", 404));
  res.status(200).json({ success: true, data: test });
});

// @desc    Delete test
// @route   DELETE /api/tests/:id
export const deleteTest = asyncHandler(async (req, res, next) => {
  const test = await Test.findByIdAndDelete(req.params.id);
  if (!test) return next(new ErrorResponse("Test not found", 404));
  res.status(200).json({ success: true, message: "Test deleted" });
});
