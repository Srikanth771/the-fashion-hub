
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Notification = require("../models/Notification");
const asyncHandler = require("../middleware/asyncHandler");
const {
  sendRegistrationEmail,
  sendForgotPasswordEmail,
} = require("../utils/mailer");

const formatUserPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  profileImage: user.profileImage || "",
  isEmailVerified: Boolean(user.isEmailVerified),
  savedPaymentMethods: user.savedPaymentMethods || [],
  createdAt: user.createdAt,
});

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});

const generateToken = (id, rememberMe = true) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    {
      expiresIn: rememberMe ? "7d" : "1d",
    }
  );
};

const sendTokenCookie = (res, token, rememberMe = true) => {
  const options = getCookieOptions();

  if (rememberMe) {
    options.maxAge = 7 * 24 * 60 * 60 * 1000;
  }

  res.cookie(
    process.env.COOKIE_NAME || "fh_token",
    token,
    options
  );
};

// ======================================
// REGISTER CUSTOMER
// POST /api/auth/register
// ======================================

exports.register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  if (!name || !email || !phone || !password) {
    res.status(400);
    throw new Error("Please fill in all required fields");
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error("Password must contain at least 6 characters");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phone.replace(/[\s-]/g, "");

  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    res.status(400);
    throw new Error("Please enter a valid email address");
  }

  if (!/^[0-9]{10}$/.test(normalizedPhone)) {
    res.status(400);
    throw new Error("Please enter a valid 10-digit mobile number");
  }

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    res.status(409);
    throw new Error("An account with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    password: hashedPassword,
    role: "customer",
  });

  const token = generateToken(user._id, true);

  sendTokenCookie(res, token, true);

  let emailSent = false;
  try {
    const mailResult = await sendRegistrationEmail({
      to: user.email,
      name: user.name,
    });
    emailSent = Boolean(mailResult?.sent);
  } catch (mailError) {
    console.error("Registration email failed:", mailError.message);
  }

  res.status(201).json({
    success: true,
    message: emailSent
      ? "Account created successfully! A confirmation email has been sent."
      : "Account created successfully",
    emailSent,
    data: formatUserPayload(user),
  });
});

// ======================================
// LOGIN CUSTOMER
// POST /api/auth/login
// ======================================

exports.login = asyncHandler(async (req, res) => {
  const { identifier, password, rememberMe = true } = req.body;

  if (!identifier || !password) {
    res.status(400);
    throw new Error("Please enter your email/mobile and password");
  }

  const normalizedIdentifier = identifier.trim().toLowerCase();

  const user = await User.findOne({
    $or: [
      { email: normalizedIdentifier },
      { phone: identifier.replace(/[\s-]/g, "") },
    ],
  }).select("+password");

  if (!user || !user.isActive) {
    res.status(401);
    throw new Error("Invalid email/mobile or password");
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    res.status(401);
    throw new Error("Invalid email/mobile or password");
  }

  const token = generateToken(user._id, Boolean(rememberMe));

  sendTokenCookie(res, token, Boolean(rememberMe));

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: formatUserPayload(user),
  });
});

// ======================================
// GET LOGGED-IN USER
// GET /api/auth/me
// ======================================

exports.getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: formatUserPayload(req.user),
  });
});

// ======================================
// UPDATE PROFILE
// PUT /api/auth/profile
// ======================================

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, email, phone } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (name !== undefined) {
    if (!String(name).trim()) {
      res.status(400);
      throw new Error("Name cannot be empty");
    }
    user.name = String(name).trim();
  }

  if (phone !== undefined) {
    const normalizedPhone = String(phone).replace(/[\s-]/g, "");
    if (normalizedPhone && !/^[0-9]{10}$/.test(normalizedPhone)) {
      res.status(400);
      throw new Error("Please enter a valid 10-digit mobile number");
    }
    user.phone = normalizedPhone;
  }

  if (email !== undefined) {
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      res.status(400);
      throw new Error("Please enter a valid email address");
    }
    if (normalizedEmail !== user.email) {
      const exists = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (exists) {
        res.status(409);
        throw new Error("Another account already uses this email");
      }
      user.email = normalizedEmail;
      user.isEmailVerified = false;
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: formatUserPayload(user),
  });
});

// ======================================
// VERIFY EMAIL
// POST /api/auth/verify-email
// ======================================

exports.verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  user.isEmailVerified = true;
  await user.save();

  await Notification.create({
    recipient: user._id,
    type: "system",
    title: "Email Verified",
    message: `Your email ${user.email} has been verified successfully.`,
  });

  res.status(200).json({
    success: true,
    message: "Email verified successfully",
    data: formatUserPayload(user),
  });
});

// ======================================
// CHANGE PASSWORD
// PUT /api/auth/change-password
// ======================================

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error("Please provide current and new password");
  }

  if (String(newPassword).length < 6) {
    res.status(400);
    throw new Error("New password must contain at least 6 characters");
  }

  const user = await User.findById(req.user._id).select("+password");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);

  if (!isMatch) {
    res.status(400);
    throw new Error("Current password is incorrect");
  }

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  await Notification.create({
    recipient: user._id,
    type: "system",
    title: "Password Changed",
    message: "Your account password was updated successfully.",
  });

  res.status(200).json({
    success: true,
    message: "Password updated successfully",
  });
});

// ======================================
// SAVED PAYMENT METHODS
// ======================================

exports.getPaymentMethods = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user.savedPaymentMethods || [],
  });
});

exports.addPaymentMethod = asyncHandler(async (req, res) => {
  const { type = "upi", label, details, holderName = "", expiry = "", isDefault = false } = req.body;

  if (!label || !details) {
    res.status(400);
    throw new Error("Payment label and details are required");
  }

  const user = await User.findById(req.user._id);

  if (isDefault || user.savedPaymentMethods.length === 0) {
    user.savedPaymentMethods.forEach((m) => {
      m.isDefault = false;
    });
  }

  user.savedPaymentMethods.push({
    type,
    label: String(label).trim(),
    details: String(details).trim(),
    holderName: String(holderName).trim(),
    expiry: String(expiry).trim(),
    isDefault: Boolean(isDefault) || user.savedPaymentMethods.length === 0,
  });

  await user.save();

  res.status(201).json({
    success: true,
    message: "Payment method saved",
    data: user.savedPaymentMethods,
  });
});

exports.setDefaultPaymentMethod = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const target = user.savedPaymentMethods.id(req.params.methodId);

  if (!target) {
    res.status(404);
    throw new Error("Payment method not found");
  }

  user.savedPaymentMethods.forEach((m) => {
    m.isDefault = m._id.toString() === req.params.methodId;
  });

  await user.save();

  res.status(200).json({
    success: true,
    message: "Default payment method updated",
    data: user.savedPaymentMethods,
  });
});

exports.deletePaymentMethod = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const target = user.savedPaymentMethods.id(req.params.methodId);

  if (!target) {
    res.status(404);
    throw new Error("Payment method not found");
  }

  const wasDefault = target.isDefault;
  user.savedPaymentMethods.pull(req.params.methodId);

  if (wasDefault && user.savedPaymentMethods.length > 0) {
    user.savedPaymentMethods[0].isDefault = true;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Payment method removed",
    data: user.savedPaymentMethods,
  });
});

// ======================================
// LOGOUT
// POST /api/auth/logout
// ======================================

exports.logout = asyncHandler(async (req, res) => {
  res.clearCookie(
    process.env.COOKIE_NAME || "fh_token",
    getCookieOptions()
  );

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

// ======================================
// FORGOT PASSWORD
// POST /api/auth/forgot-password
// ======================================

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    res.status(400);
    throw new Error("Please enter a valid email address");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    // Generic response to avoid leaking registered emails
    return res.status(200).json({
      success: true,
      message:
        "If an account exists with this email, a password reset link has been sent.",
    });
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const origin =
    req.get("origin") || process.env.CLIENT_URL || "http://localhost:5173";
  const resetUrl = `${origin}/reset-password?token=${rawToken}`;

  let emailSent = false;
  try {
    const mailResult = await sendForgotPasswordEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });
    emailSent = Boolean(mailResult?.sent);
  } catch (mailError) {
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save({ validateBeforeSave: false });
    console.error("Forgot password email error:", mailError.message);
    res.status(500);
    throw new Error("Failed to send password reset email. Please check mail settings.");
  }

  res.status(200).json({
    success: true,
    emailSent,
    message: emailSent
      ? "Password reset link has been sent to your registered email address."
      : "Reset link generated (configure SMTP_PASS in backend/.env to send real Gmail emails).",
    ...(process.env.NODE_ENV !== "production" && !emailSent ? { resetUrl } : {}),
  });
});

// ======================================
// RESET PASSWORD
// POST /api/auth/reset-password
// ======================================

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    res.status(400);
    throw new Error("Reset token and new password are required");
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error("Password must contain at least 6 characters");
  }

  const hashedToken = crypto
    .createHash("sha256")
    .update(token.trim())
    .digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+password +resetPasswordToken +resetPasswordExpires");

  if (!user) {
    res.status(400);
    throw new Error("Password reset link is invalid or has expired");
  }

  user.password = await bcrypt.hash(password, 12);
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  await Notification.create({
    user: user._id,
    title: "Password Reset Successful",
    message: "Your account password was reset using your email link.",
    type: "system",
  });

  res.status(200).json({
    success: true,
    message: "Password reset successful! You can now log in with your new password.",
  });
});
