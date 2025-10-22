import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import User from "../models/User.js";

// ============================================================================
// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
// ============================================================================
export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("-password");
  res.status(200).json({ success: true, count: users.length, data: users });
});

// ============================================================================
// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private/Admin
// ============================================================================
export const getUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select("-password");
  if (!user) {
    return next(new ErrorResponse(`User not found with id ${req.params.id}`, 404));
  }

  res.status(200).json({ success: true, data: user });
});

// ============================================================================
// @desc    Create user (Admin only)
// @route   POST /api/users
// @access  Private/Admin
// ============================================================================
export const createUser = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone, role } = req.body;

  if (!name || !email || !password) {
    return next(new ErrorResponse("Please provide name, email, and password", 400));
  }

  const existing = await User.findOne({ email });
  if (existing) return next(new ErrorResponse("User already exists", 400));

  const user = await User.create({ name, email, password, phone, role });

  res.status(201).json({ success: true, data: user });
});

// ============================================================================
// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private/Admin
// ============================================================================
export const updateUser = asyncHandler(async (req, res, next) => {
  const fieldsToUpdate = { ...req.body };

  // prevent password changes here (use /auth/updatepassword)
  delete fieldsToUpdate.password;

  const user = await User.findByIdAndUpdate(req.params.id, fieldsToUpdate, {
    new: true,
    runValidators: true,
  }).select("-password");

  if (!user) {
    return next(new ErrorResponse(`User not found with id ${req.params.id}`, 404));
  }

  res.status(200).json({ success: true, data: user });
});

// ============================================================================
// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
// ============================================================================
export const deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return next(new ErrorResponse(`User not found with id ${req.params.id}`, 404));
  }

  res.status(200).json({ success: true, message: "User deleted" });
});

// ============================================================================
// @desc    Get user hours (or similar metric)
// @route   GET /api/users/:id/hours
// @access  Private (user can view self, admin can view all)
// ============================================================================
export const getUserHours = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select("name role Hours");

  if (!user) return next(new ErrorResponse("User not found", 404));

  const isAdmin = req.user.role === "Admin";
  const isSelf = req.user.id === req.params.id;

  if (!isAdmin && !isSelf) {
    return next(
      new ErrorResponse("You are not authorized to view this user's hours", 403)
    );
  }

  res.status(200).json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      role: user.role,
      hours: user.Hours ?? 0,
    },
  });
});

// ============================================================================
// @desc    Get detailed user info
// @route   GET /api/users/:id/details
// @access  Private (Admin can view all, user can view own)
// ============================================================================
export const getUserDetailsById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id).select(
    "name email phone role createdAt Hours"
  );

  if (!user) {
    return next(new ErrorResponse(`User not found with id ${req.params.id}`, 404));
  }

  const isAdmin = req.user.role === "Admin";
  const isSelf = req.user.id === req.params.id;

  if (!isAdmin && !isSelf) {
    return next(new ErrorResponse("Not authorized to view this user", 403));
  }

  res.status(200).json({ success: true, data: user });
});
