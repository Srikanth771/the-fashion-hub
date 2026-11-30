
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const StockMovement = require("../models/StockMovement");
const Notification = require("../models/Notification");
const User = require("../models/User");
const asyncHandler = require("../middleware/asyncHandler");

const createOrderNumber = () =>
  `FH-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

// Create customer order from cart
exports.createOrder = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id
  });

  if (!cart || cart.items.length === 0) {
    res.status(400);
    throw new Error("Your cart is empty");
  }

  if (!req.body.shippingAddress) {
    res.status(400);
    throw new Error("Shipping address is required");
  }

  const session = await Order.startSession();
  let createdOrder;

  try {
    await session.withTransaction(async () => {
      let subtotal = 0;
      const orderItems = [];

      for (const line of cart.items) {
        const product = await Product.findById(line.product).session(session);

        const stock = await Inventory.findOne({
          product: line.product,
          sku: line.sku
        }).session(session);

        if (!product || !stock || stock.quantity - stock.reservedQuantity < line.quantity) {
          throw new Error(`Insufficient stock for ${line.sku}`);
        }

        stock.quantity -= line.quantity;
        await stock.save({ session });

        await StockMovement.create([{
          product: line.product,
          inventory: stock._id,
          sku: line.sku,
          type: "SALE",
          quantity: line.quantity,
          reason: "Online order",
          performedBy: req.user._id
        }], { session });

        subtotal += line.price * line.quantity;

        orderItems.push({
          product: line.product,
          name: product.name,
          sku: line.sku,
          size: line.size,
          color: line.color,
          quantity: line.quantity,
          price: line.price
        });
      }

      const shippingCharge = subtotal >= 5000 ? 0 : 250;
      const tax = Number((subtotal * 0.18).toFixed(2));
      const totalAmount = Number(
        (subtotal + shippingCharge + tax).toFixed(2)
      );

      const orders = await Order.create([{
        orderNumber: createOrderNumber(),
        user: req.user._id,
        orderType: "online",
        customer: {
          name: req.user.name,
          email: req.user.email,
          phone: req.user.phone
        },
        items: orderItems,
        shippingAddress: req.body.shippingAddress,
        subtotal,
        shippingCharge,
        tax,
        totalAmount,
        paymentMethod: req.body.paymentMethod || "razorpay",
        paymentStatus: "pending",
        orderStatus: "pending"
      }], { session });

      createdOrder = orders[0];

      cart.items = [];
      await cart.save({ session });
    });
  } finally {
    await session.endSession();
  }

  const admins = await User.find({
    role: "admin",
    isActive: true
  }).select("_id");

  if (admins.length) {
    await Notification.insertMany(
      admins.map(admin => ({
        recipient: admin._id,
        type: "new_order",
        title: "New order received",
        message: `Order ${createdOrder.orderNumber} was placed`,
        referenceType: "order",
        referenceId: createdOrder._id
      }))
    );
  }

  res.status(201).json({
    success: true,
    message: "Order created. Payment is pending verification.",
    data: createdOrder
  });
});

// Customer order history
exports.getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    user: req.user._id
  }).sort({ createdAt: -1 });

  res.json({
    success: true,
    data: orders
  });
});

// Admin all orders
exports.getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .populate("user", "name email phone")
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({
    success: true,
    data: orders
  });
});

// View one order
exports.getOrderById = asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin"
    ? { _id: req.params.id }
    : { _id: req.params.id, user: req.user._id };

  const order = await Order.findOne(filter)
    .populate("user", "name email phone");

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  res.json({
    success: true,
    data: order
  });
});

// Admin update order status
exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const allowedStatuses = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "returned",
    "completed"
  ];

  const { orderStatus } = req.body;

  if (!allowedStatuses.includes(orderStatus)) {
    res.status(400);
    throw new Error("Invalid order status");
  }

  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { orderStatus },
    { new: true, runValidators: true }
  );

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  res.json({
    success: true,
    message: "Order status updated",
    data: order
  });
});

