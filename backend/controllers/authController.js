
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const asyncHandler = require("../middleware/asyncHandler");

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

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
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
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });
});

// ======================================
// GET LOGGED-IN USER
// GET /api/auth/me
// ======================================

exports.getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role,
    },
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
