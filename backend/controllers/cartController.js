
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const asyncHandler = require("../middleware/asyncHandler");

exports.getCart = asyncHandler(async (req, res) => {
  let cart = await Cart.findOne({
    user: req.user._id
  }).populate("items.product", "name images price discountPrice");

  if (!cart) {
    cart = await Cart.create({
      user: req.user._id,
      items: []
    });
  }

  res.json({
    success: true,
    data: cart
  });
});

exports.addToCart = asyncHandler(async (req, res) => {
  const { productId, sku, size, color, quantity = 1 } = req.body;

  if (!productId || !sku || !Number.isInteger(quantity) || quantity < 1) {
    res.status(400);
    throw new Error("Valid product, SKU and quantity are required");
  }

  const product = await Product.findOne({
    _id: productId,
    isActive: true
  });

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  const stock = await Inventory.findOne({
    product: productId,
    sku
  });

  const existingCart = await Cart.findOne({
    user: req.user._id
  });

  const existingItem = existingCart?.items.find(
    item => item.sku === sku
  );

  const requestedQuantity =
    quantity + (existingItem?.quantity || 0);

  if (
    !stock ||
    stock.quantity - stock.reservedQuantity < requestedQuantity
  ) {
    res.status(400);
    throw new Error("Insufficient stock");
  }

  let cart = existingCart;

  if (!cart) {
    cart = new Cart({
      user: req.user._id,
      items: []
    });
  }

  const price = product.discountPrice ?? product.price;

  if (existingItem) {
    existingItem.quantity = requestedQuantity;
  } else {
    cart.items.push({
      product: productId,
      sku,
      size,
      color,
      quantity,
      price
    });
  }

  await cart.save();
  await cart.populate("items.product", "name images price discountPrice");

  res.json({
    success: true,
    message: "Product added to cart",
    data: cart
  });
});

exports.updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;

  if (!Number.isInteger(quantity) || quantity < 1) {
    res.status(400);
    throw new Error("Invalid quantity");
  }

  const cart = await Cart.findOne({
    user: req.user._id
  });

  if (!cart) {
    res.status(404);
    throw new Error("Cart not found");
  }

  const item = cart.items.id(req.params.itemId);

  if (!item) {
    res.status(404);
    throw new Error("Cart item not found");
  }

  const stock = await Inventory.findOne({
    product: item.product,
    sku: item.sku
  });

  if (
    !stock ||
    stock.quantity - stock.reservedQuantity < quantity
  ) {
    res.status(400);
    throw new Error("Insufficient stock");
  }

  item.quantity = quantity;

  await cart.save();

  res.json({
    success: true,
    data: cart
  });
});

exports.removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id
  });

  if (!cart) {
    res.status(404);
    throw new Error("Cart not found");
  }

  cart.items.pull(req.params.itemId);

  await cart.save();

  res.json({
    success: true,
    message: "Cart item removed",
    data: cart
  });
});

exports.clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id
  });

  if (cart) {
    cart.items = [];
    await cart.save();
  }

  res.json({
    success: true,
    message: "Cart cleared successfully"
  });
});
