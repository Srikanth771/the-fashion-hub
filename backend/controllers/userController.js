
const User = require("../models/User");
const asyncHandler = require("../middleware/asyncHandler");

exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find({
    role: "customer"
  })
    .select("-password")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: users.length,
    data: users
  });
});

exports.getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");

  if (!user) {
    res.status(404);
    throw new Error("Customer not found");
  }

  res.json({
    success: true,
    data: user
  });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const allowedFields = {};

  ["name", "phone", "isActive"].forEach((field) => {
    if (req.body[field] !== undefined) {
      allowedFields[field] = req.body[field];
    }
  });

  const user = await User.findByIdAndUpdate(
    req.params.id,
    allowedFields,
    { new: true, runValidators: true }
  ).select("-password");

  if (!user) {
    res.status(404);
    throw new Error("Customer not found");
  }

  res.json({
    success: true,
    message: "Customer updated successfully",
    data: user
  });
});
