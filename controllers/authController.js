import bcrypt from "bcryptjs";
import crypto from "crypto";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import ErrorResponse from "../utils/errorResponse.js";
import generateToken from "../utils/generateToken.js";
import sendEmail from "../utils/sendEmail.js";

// ========================= REGISTER USER =========================
// @desc    Register a new user (Admin can create roles)
// @route   POST /api/auth/register
// @access  Admin
export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone, role } = req.body;

  // Check if user already exists
  const existing = await User.findOne({ email });
  if (existing) return next(new ErrorResponse("User already exists", 400));

  // Create user directly (no verification)
  const user = await User.create({
    name,
    email,
    password,
    phone,
    role,
  });

  sendTokenResponse(user, 200, res);
});

// ========================= LOGIN =========================
// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password)
    return next(new ErrorResponse("Please provide email and password", 400));

  const user = await User.findOne({ email }).select("+password");
  if (!user) return next(new ErrorResponse("Invalid credentials", 401));

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return next(new ErrorResponse("Invalid credentials", 401));

  sendTokenResponse(user, 200, res);
});

// ========================= GET CURRENT USER =========================
// @desc    Get logged-in user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).select("-password");
  if (!user) return next(new ErrorResponse("User not found", 404));

  res.json({ success: true, data: user });
});

// ========================= UPDATE USER DETAILS =========================
// @desc    Update profile details
// @route   PUT /api/auth/update
// @access  Private
export const updateDetails = asyncHandler(async (req, res, next) => {
  const { name, email, phone } = req.body;
  const updateFields = {
    ...(name && { name }),
    ...(email && { email }),
    ...(phone && { phone }),
  };

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updateFields },
    { new: true, runValidators: true }
  ).select("-password");

  if (!user) return next(new ErrorResponse("User not found", 404));

  res.json({ success: true, data: user });
});

// ========================= UPDATE PASSWORD =========================
// @desc    Change user password
// @route   PUT /api/auth/updatepassword
// @access  Private
export const updatePassword = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).select("+password");
  const { currentPassword, newPassword } = req.body;

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) return next(new ErrorResponse("Incorrect password", 400));

  user.password = newPassword;
  await user.save();

  sendTokenResponse(user, 200, res);
});

// ========================= FORGOT PASSWORD =========================
// @desc    Forgot password - send OTP
// @route   POST /api/auth/forgotpassword
// @access  Public
export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) return next(new ErrorResponse("User not found", 404));

  const otp = crypto.randomBytes(3).toString("hex").toUpperCase();
  user.resetPasswordToken = otp;
  user.resetPasswordExpire = Date.now() + 30 * 60 * 1000;
  await user.save();

  const message = `
    <div style="font-family:sans-serif;background:#fff;padding:20px;border:1px solid #ddd;border-radius:8px;">
      <h2>Password Reset OTP</h2>
      <p>Your OTP code for password reset is:</p>
      <p style="font-size:26px;font-weight:bold;color:#DC2626;">${otp}</p>
      <p>Valid for 30 minutes only.</p>
    </div>
  `;

  await sendEmail({
    email: user.email,
    subject: "Password Reset OTP",
    message,
  });

  res.json({ success: true, message: "OTP sent to email" });
});

// ========================= RESET PASSWORD =========================
// @desc    Reset password with OTP
// @route   POST /api/auth/resetpassword
// @access  Public
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { email, otp, newPassword } = req.body;
  const user = await User.findOne({
    email,
    resetPasswordToken: otp,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) return next(new ErrorResponse("Invalid or expired OTP", 400));

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  res.json({ success: true, message: "Password reset successful" });
});

// ========================= LOGOUT =========================
// @desc    Logout user
// @route   GET /api/auth/logout
// @access  Private
export const logout = asyncHandler(async (req, res) => {
  res.cookie("token", "none", {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });
  res.json({ success: true, message: "Logged out successfully" });
});

// ========================= HELPER: Send Token Response =========================
const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id, user.role);

  const options = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  };

  res.status(statusCode).cookie("token", token, options).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
};
