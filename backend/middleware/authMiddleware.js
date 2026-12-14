
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("./asyncHandler");

// ==========================================
// PROTECT ROUTES - AUTHENTICATED USERS ONLY
// ==========================================
const protect = asyncHandler(async (req, res, next) => {
  const cookieName = process.env.COOKIE_NAME || "fh_token";

  // Get token from HTTP-only cookie or Authorization header
  const token =
    req.cookies?.[cookieName] ||
    req.headers.authorization?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Please login first",
    });
  }

  // Verify JWT token
  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }

  // Validate decoded user ID
  if (!decoded.id) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token",
    });
  }

  // Always fetch the latest user information from MongoDB
  const user = await User.findById(decoded.id);

  if (!user || !user.isActive) {
    return res.status(401).json({
      success: false,
      message: "User account is unavailable",
    });
  }

  // Attach authenticated user to request
  req.user = user;

  // Temporary debugging information
  console.log("========== AUTHENTICATION CHECK ==========");
  console.log("User Email:", user.email);
  console.log("User Role:", user.role);
  console.log("User Active:", user.isActive);
  console.log("==========================================");

  next();
});

// ==========================================
// ADMIN ONLY - RESTRICT ADMIN ROUTES
// ==========================================
const adminOnly = (req, res, next) => {
  console.log("============== ADMIN CHECK ===============");
  console.log("Email:", req.user?.email);
  console.log("Role:", req.user?.role);
  console.log("==========================================");

  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access only",
    });
  }

  next();
};

// ==========================================
// EXPORT MIDDLEWARE
// ==========================================
module.exports = {
  protect,
  adminOnly,
};
