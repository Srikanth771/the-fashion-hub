
const Wishlist = require("../models/Wishlist");
const asyncHandler = require("../middleware/asyncHandler");

exports.getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({
    user: req.user._id
  }).populate("products");

  if (!wishlist) {
    wishlist = await Wishlist.create({
      user: req.user._id,
      products: []
    });
  }

  res.json({
    success: true,
    data: wishlist
  });
});

exports.addToWishlist = asyncHandler(async (req, res) => {
  if (!req.body.productId) {
    res.status(400);
    throw new Error("Product ID is required");
  }

  const wishlist = await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $addToSet: { products: req.body.productId } },
    { new: true, upsert: true }
  ).populate("products");

  res.json({
    success: true,
    message: "Product added to wishlist",
    data: wishlist
  });
});

exports.removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: req.params.productId } },
    { new: true }
  ).populate("products");

  if (!wishlist) {
    res.status(404);
    throw new Error("Wishlist not found");
  }

  res.json({
    success: true,
    message: "Product removed",
    data: wishlist
  });
});
