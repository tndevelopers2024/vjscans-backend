const Test = require("../models/Test");
const ErrorResponse = require("../utils/errorResponse");
const asyncHandler = require("../utils/asyncHandler");

// @desc Create Test
// @route POST /api/v1/tests
exports.createTest = asyncHandler(async (req, res, next) => {
  const test = await Test.create(req.body);
  res.status(201).json({ success: true, data: test });
});

// @desc Get all tests
// @route GET /api/v1/tests
exports.getAllTests = asyncHandler(async (req, res) => {
  const tests = await Test.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: tests.length, data: tests });
});

// @desc Get single test
// @route GET /api/v1/tests/:id
exports.getTestById = asyncHandler(async (req, res, next) => {
  const test = await Test.findById(req.params.id);
  if (!test) return next(new ErrorResponse("Test not found", 404));
  res.status(200).json({ success: true, data: test });
});

// @desc Update test
// @route PUT /api/v1/tests/:id
exports.updateTest = asyncHandler(async (req, res, next) => {
  const test = await Test.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!test) return next(new ErrorResponse("Test not found", 404));
  res.status(200).json({ success: true, data: test });
});

// @desc Delete test
// @route DELETE /api/v1/tests/:id
exports.deleteTest = asyncHandler(async (req, res, next) => {
  const test = await Test.findByIdAndDelete(req.params.id);
  if (!test) return next(new ErrorResponse("Test not found", 404));
  res.status(200).json({ success: true, message: "Test deleted" });
});
