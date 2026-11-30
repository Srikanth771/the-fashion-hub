
const Coupon = require("../models/Coupon");
const asyncHandler = require("../middleware/asyncHandler");

exports.getCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({
    createdAt: -1
  });

  res.json({
    success: true,
    data: coupons
  });
});

exports.createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({
    ...req.body,
    code: String(req.body.code || "").toUpperCase()
  });

  res.status(201).json({
    success: true,
    message: "Coupon created",
    data: coupon
  });
});

exports.updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  if (!coupon) {
    res.status(404);
    throw new Error("Coupon not found");
  }

  res.json({
    success: true,
    data: coupon
  });
});

exports.deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);

  if (!coupon) {
    res.status(404);
    throw new Error("Coupon not found");
  }

  res.json({
    success: true,
    message: "Coupon deleted"
  });
});

exports.validateCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body.code || "").toUpperCase();
  const orderAmount = Number(req.body.orderAmount);

  if (!Number.isFinite(orderAmount) || orderAmount < 0) {
    res.status(400);
    throw new Error("Invalid order amount");
  }

  const coupon = await Coupon.findOne({
    code,
    isActive: true
  });

  const now = new Date();

  if (
    !coupon ||
    (coupon.startsAt && coupon.startsAt > now) ||
    (coupon.expiryDate && coupon.expiryDate < now) ||
    (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit)
  ) {
    res.status(400);
    throw new Error("Invalid or expired coupon");
  }

  if (orderAmount < coupon.minimumOrderAmount) {
    res.status(400);
    throw new Error(
      `Minimum order amount is ₹${coupon.minimumOrderAmount}`
    );
  }

  let discount =
    coupon.discountType === "percentage"
      ? orderAmount * coupon.discountValue / 100
      : coupon.discountValue;

  if (coupon.maximumDiscount != null) {
    discount = Math.min(discount, coupon.maximumDiscount);
  }

  discount = Math.min(orderAmount, Number(discount.toFixed(2)));

  res.json({
    success: true,
    data: {
      code,
      discount,
      finalAmount: Number((orderAmount - discount).toFixed(2))
    }
  });
});
