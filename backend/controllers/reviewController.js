
const Review = require("../models/Review");
const asyncHandler = require("../middleware/asyncHandler");

exports.createReview = asyncHandler(async (req, res) => {
  const { product, rating, comment } = req.body;

  if (!product || !rating) {
    res.status(400);
    throw new Error("Product and rating are required");
  }

  const review = await Review.findOneAndUpdate(
    { user: req.user._id, product },
    {
      rating: Number(rating),
      comment: String(comment || "").trim(),
      isApproved: true
    },
    { upsert: true, new: true, runValidators: true }
  ).populate("product", "name slug images");

  res.status(201).json({
    success: true,
    message: "Review submitted successfully",
    data: review
  });
});

exports.getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate("product", "name slug images price discountPrice brand")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: reviews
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

exports.updateReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const review = await Review.findById(req.params.id);

  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  if (rating !== undefined) review.rating = Number(rating);
  if (comment !== undefined) review.comment = String(comment).trim();
  await review.save();

  const populated = await Review.findById(review._id)
    .populate("user", "name email")
    .populate("product", "name");

  res.json({
    success: true,
    message: "Review updated successfully",
    data: populated,
  });
});

exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  res.json({
    success: true,
    message: "Review deleted successfully",
  });
});
