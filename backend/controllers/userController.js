
const User = require("../models/User");
const Order = require("../models/Order");
const Address = require("../models/Address");
const asyncHandler = require("../middleware/asyncHandler");

exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find({
    role: "customer",
  })
    .select("-password")
    .sort({ createdAt: -1 })
    .lean();

  const userIds = users.map((u) => u._id);

  const [orders, addresses] = await Promise.all([
    Order.find({ user: { $in: userIds } })
      .select("user totalAmount orderStatus shippingAddress createdAt")
      .sort({ createdAt: -1 })
      .lean(),
    Address.find({ user: { $in: userIds } })
      .select("user city pincode isDefault")
      .sort({ isDefault: -1, createdAt: -1 })
      .lean(),
  ]);

  const orderStatsMap = new Map();
  orders.forEach((o) => {
    const uid = String(o.user);
    const prev = orderStatsMap.get(uid) || {
      ordersCount: 0,
      totalSpent: 0,
      lastCity: "",
      lastPincode: "",
    };
    prev.ordersCount += 1;
    if (o.orderStatus !== "cancelled") {
      prev.totalSpent += Number(o.totalAmount || 0);
    }
    if (!prev.lastCity && o.shippingAddress?.city) {
      prev.lastCity = o.shippingAddress.city;
    }
    if (!prev.lastPincode && o.shippingAddress?.pincode) {
      prev.lastPincode = o.shippingAddress.pincode;
    }
    orderStatsMap.set(uid, prev);
  });

  const addressMap = new Map();
  addresses.forEach((a) => {
    const uid = String(a.user);
    if (!addressMap.has(uid)) {
      addressMap.set(uid, a);
    }
  });

  const enriched = users.map((u) => {
    const uid = String(u._id);
    const stats = orderStatsMap.get(uid) || {
      ordersCount: 0,
      totalSpent: 0,
      lastCity: "",
      lastPincode: "",
    };
    const addr = addressMap.get(uid);
    const spent = stats.totalSpent;
    const tier = spent >= 20000 ? "Gold" : spent >= 8000 ? "Silver" : "New";

    return {
      ...u,
      city: addr?.city || stats.lastCity || "N/A",
      pincode: addr?.pincode || stats.lastPincode || "N/A",
      ordersCount: stats.ordersCount,
      totalSpent: spent,
      tier,
    };
  });

  res.json({
    success: true,
    count: enriched.length,
    data: enriched,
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
