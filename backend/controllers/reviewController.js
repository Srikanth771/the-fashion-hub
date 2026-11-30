
const Review = require("../models/Review");
const asyncHandler = require("../middleware/asyncHandler");

exports.createReview = asyncHandler(async (req, res) => {
  const { product, rating, comment } = req.body;

  const review = await Review.create({
    user: req.user._id,
    product,
    rating,
    comment
  });

  res.status(201).json({
    success: true,
    message: "Review submitted for approval",
    data: review
  });
});

exports.getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    product: req.params.productId,
    isApproved: true
  })
    .populate("user", "name")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: reviews
  });
});

exports.getAllReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find()
    .populate("user", "name email")
    .populate("product", "name")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: reviews
  });
});

exports.moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { isApproved: Boolean(req.body.isApproved) },
    { new: true }
  );

  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  res.json({
    success: true,
    message: "Review updated",
    data: review
  });
});
