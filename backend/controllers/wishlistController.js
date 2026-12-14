
const Wishlist = require("../models/Wishlist");
const asyncHandler = require("../middleware/asyncHandler");
const { attachCategories, attachInventory } = require("./productController");

const enrichWishlist = async (wishlist) => {
  const plain = wishlist.toObject ? wishlist.toObject() : wishlist;
  const activeProducts = (plain.products || [])
    .filter((p) => p && p._id && p.isActive !== false);

  if (!activeProducts.length) {
    return { ...plain, products: [] };
  }

  const withCategories = await attachCategories(activeProducts);
  const withInventory = await attachInventory(withCategories);
  return { ...plain, products: withInventory };
};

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

  const enriched = await enrichWishlist(wishlist);

  res.json({
    success: true,
    data: enriched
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

  const enriched = await enrichWishlist(wishlist);

  res.json({
    success: true,
    message: "Product added to wishlist",
    data: enriched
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

  const enriched = await enrichWishlist(wishlist);

  res.json({
    success: true,
    message: "Product removed",
    data: enriched
  });
});
