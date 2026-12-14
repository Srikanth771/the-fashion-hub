
const Payment = require("../models/Payment");
const Order = require("../models/Order");
const asyncHandler = require("../middleware/asyncHandler");

exports.createPayment = asyncHandler(async (req, res) => {
  const { orderId, gateway } = req.body;

  const order = await Order.findOne({
    _id: orderId,
    user: req.user._id
  });

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  if (order.paymentStatus === "paid") {
    res.status(400);
    throw new Error("Order is already paid");
  }

  const payment = await Payment.create({
    order: order._id,
    user: req.user._id,
    gateway: gateway || "razorpay",
    amount: order.totalAmount,
    currency: "INR",
    status: "created"
  });

  res.status(201).json({
    success: true,
    message: "Payment record created. Gateway integration is pending.",
    data: payment
  });
});

exports.getMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id })
    .populate("order", "orderNumber totalAmount orderStatus paymentMethod createdAt")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: payments
  });
});

exports.getPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find()
    .populate("order", "orderNumber totalAmount")
    .populate("user", "name email")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: payments
  });
});
