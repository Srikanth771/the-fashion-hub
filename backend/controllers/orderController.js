
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const StockMovement = require("../models/StockMovement");
const Notification = require("../models/Notification");
const Payment = require("../models/Payment");
const Coupon = require("../models/Coupon");
const User = require("../models/User");
const asyncHandler = require("../middleware/asyncHandler");
const { sendOrderConfirmationEmail } = require("../utils/mailer");

// ======================================
// HELPER FUNCTIONS
// ======================================

const createOrderNumber = () =>
  `FH-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}${Math.floor(
    10 + Math.random() * 89
  )}`;

const normalizeShippingAddress = (raw = {}, user = {}) => ({
  name: raw.name || raw.fullName || user.name || "",
  phone: raw.phone || user.phone || "",
  addressLine1: raw.addressLine1 || raw.address || "",
  addressLine2: raw.addressLine2 || raw.landmark || "",
  city: raw.city || "",
  state: raw.state || "",
  pincode: raw.pincode || "",
  country: raw.country || "India",
});

// ======================================
// CUSTOMER: CREATE ORDER
// ======================================

exports.createOrder = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id,
  });

  const directItems =
    Array.isArray(req.body.items) && req.body.items.length > 0
      ? req.body.items
      : null;

  const sourceLines = directItems || cart?.items || [];

  if (!sourceLines.length) {
    res.status(400);
    throw new Error("Your cart is empty");
  }

  if (!req.body.shippingAddress) {
    res.status(400);
    throw new Error("Shipping address is required");
  }

  const shippingAddress = normalizeShippingAddress(
    req.body.shippingAddress,
    req.user
  );

  if (
    !shippingAddress.addressLine1 ||
    !shippingAddress.city ||
    !shippingAddress.pincode
  ) {
    res.status(400);
    throw new Error("Complete shipping address is required");
  }

  const paymentMethod = [
    "cod",
    "cash",
    "upi",
    "card",
    "razorpay",
    "stripe",
    "other",
  ].includes(String(req.body.paymentMethod || "").toLowerCase())
    ? String(req.body.paymentMethod).toLowerCase()
    : "cod";

  const isPrepaid = ["upi", "card", "razorpay", "stripe"].includes(
    paymentMethod
  );

  const session = await Order.startSession();

  let createdOrder;

  try {
    await session.withTransaction(async () => {
      let subtotal = 0;
      const orderItems = [];

      // ======================================
      // PROCESS CART ITEMS
      // ======================================

      for (const line of sourceLines) {
        const productId = line.product || line.productId;
        const qty = Number(line.quantity || 1);

        const product = await Product.findById(productId).session(session);

        if (!product || !product.isActive) {
          throw new Error("One or more products are unavailable");
        }

        const targetSku = line.sku || product.variants?.[0]?.sku;

        let stock = targetSku
          ? await Inventory.findOne({
              product: product._id,
              sku: targetSku,
            }).session(session)
          : null;

        if (!stock) {
          stock = await Inventory.findOne({
            product: product._id,
          }).session(session);
        }

        if (!stock || stock.quantity - stock.reservedQuantity < qty) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }

        stock.quantity -= qty;

        await stock.save({ session });

        await StockMovement.create(
          [
            {
              product: product._id,
              inventory: stock._id,
              sku: stock.sku,
              type: "SALE",
              quantity: qty,
              reason: "Online order",
              performedBy: req.user._id,
            },
          ],
          { session }
        );

        const unitPrice = product.discountPrice ?? product.price;

        subtotal += unitPrice * qty;

        orderItems.push({
          product: product._id,
          name: product.name,
          sku: stock.sku,
          size: line.size || stock.size || "",
          color: line.color || stock.color || "",
          quantity: qty,
          price: unitPrice,
        });
      }

      // ======================================
      // APPLY COUPON
      // ======================================

      let discount = 0;
      let appliedCouponCode = null;

      if (req.body.couponCode) {
        const code = String(req.body.couponCode)
          .trim()
          .toUpperCase();

        const coupon = await Coupon.findOne({
          code,
          isActive: true,
        }).session(session);

        const now = new Date();

        if (
          coupon &&
          (!coupon.startsAt || coupon.startsAt <= now) &&
          (!coupon.expiryDate || coupon.expiryDate >= now) &&
          (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) &&
          subtotal >= (coupon.minimumOrderAmount || 0)
        ) {
          discount =
            coupon.discountType === "percentage"
              ? (subtotal * coupon.discountValue) / 100
              : coupon.discountValue;

          if (coupon.maximumDiscount != null) {
            discount = Math.min(discount, coupon.maximumDiscount);
          }

          discount = Math.min(subtotal, Number(discount.toFixed(2)));

          coupon.usedCount += 1;

          await coupon.save({ session });

          appliedCouponCode = code;
        }
      }

      // ======================================
      // PRICE CALCULATION
      // ======================================

      const shippingCharge = subtotal >= 999 ? 0 : 49;
      const tax = 0;

      const totalAmount = Number(
        Math.max(
          0,
          subtotal - discount + shippingCharge + tax
        ).toFixed(2)
      );

      // ======================================
      // CREATE ORDER
      // ======================================

      const now = new Date();

      const estimatedDelivery = new Date(
        now.getTime() + 4 * 24 * 60 * 60 * 1000
      );

      const orderNum = createOrderNumber();

      const orders = await Order.create(
        [
          {
            orderNumber: orderNum,
            user: req.user._id,
            orderType: "online",

            customer: {
              name:
                req.body.customer?.name ||
                shippingAddress.name ||
                req.user.name,

              email:
                req.body.customer?.email ||
                req.user.email,

              phone:
                req.body.customer?.phone ||
                shippingAddress.phone ||
                req.user.phone,
            },

            items: orderItems,
            shippingAddress,

            subtotal,
            discount,
            shippingCharge,
            tax,
            totalAmount,

            couponCode: appliedCouponCode,

            paymentMethod,
            paymentStatus: isPrepaid ? "paid" : "pending",
            orderStatus: isPrepaid ? "confirmed" : "pending",

            trackingInfo: {
              carrier: "Fashion Hub Express",
              trackingNumber: `TRK-${orderNum.replace("FH-", "")}`,
              estimatedDelivery,

              statusHistory: [
                {
                  status: "pending",
                  note: "Order placed by customer",
                  timestamp: now,
                },

                ...(isPrepaid
                  ? [
                      {
                        status: "confirmed",
                        note: `Payment verified via ${paymentMethod.toUpperCase()}`,
                        timestamp: now,
                      },
                    ]
                  : []),
              ],
            },
          },
        ],
        { session }
      );

      createdOrder = orders[0];

      // ======================================
      // CREATE PAYMENT RECORD
      // ======================================

      if (isPrepaid) {
        const gatewayMap = {
          upi: "upi",
          card: "razorpay",
          razorpay: "razorpay",
          stripe: "stripe",
        };

        await Payment.create(
          [
            {
              order: createdOrder._id,
              user: req.user._id,
              gateway: gatewayMap[paymentMethod] || "razorpay",
              gatewayOrderId: `gw_ord_${Date.now()}`,
              gatewayPaymentId: `pay_${Date.now()}`,
              amount: totalAmount,
              currency: "INR",
              status: "success",
            },
          ],
          { session }
        );
      }

      // ======================================
      // CLEAR CART
      // ======================================

      if (!directItems && cart) {
        cart.items = [];
        await cart.save({ session });
      }
    });
  } finally {
    await session.endSession();
  }

  // ======================================
  // CREATE NOTIFICATIONS
  // ======================================

  const admins = await User.find({
    role: "admin",
    isActive: true,
  }).select("_id");

  const notificationsToInsert = [
    {
      recipient: req.user._id,
      type: "order",
      title: "Order Placed Successfully!",
      message: `Your order ${createdOrder.orderNumber} (₹${createdOrder.totalAmount.toLocaleString(
        "en-IN"
      )}) has been placed.`,
      referenceType: "order",
      referenceId: createdOrder._id,
    },

    ...admins.map((admin) => ({
      recipient: admin._id,
      type: "new_order",
      title: "New order received",
      message: `Order ${createdOrder.orderNumber} was placed`,
      referenceType: "order",
      referenceId: createdOrder._id,
    })),
  ];

  await Notification.insertMany(notificationsToInsert);

  const recipientEmail = req.user?.email || createdOrder?.customer?.email;
  if (recipientEmail) {
    sendOrderConfirmationEmail({
      to: recipientEmail,
      name: req.user?.name || createdOrder?.customer?.name,
      order: createdOrder,
    }).catch((e) => console.error("Order email failed:", e.message));
  }

  res.status(201).json({
    success: true,
    message: isPrepaid
      ? "Order placed and payment confirmed!"
      : "Order placed successfully!",
    data: createdOrder,
  });
});

// ======================================
// CUSTOMER: GET MY ORDERS
// ======================================

exports.getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    user: req.user._id,
  })
    .populate("items.product", "name slug images brand")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: orders,
  });
});

// ======================================
// CUSTOMER / ADMIN: TRACK ORDER
// ======================================

exports.trackOrder = asyncHandler(async (req, res) => {
  const queryVal = String(req.params.orderNumber || "").trim();

  if (!queryVal) {
    res.status(400);
    throw new Error("Order number is required");
  }

  const isObjectId = /^[a-fA-F0-9]{24}$/.test(queryVal);

  const filter = isObjectId
    ? { _id: queryVal }
    : {
        orderNumber: {
          $regex: `^${queryVal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          $options: "i",
        },
      };

  if (req.user.role !== "admin") {
    filter.user = req.user._id;
  }

  const order = await Order.findOne(filter)
    .populate("items.product", "name slug images brand")
    .populate("user", "name email phone");

  if (!order) {
    res.status(404);
    throw new Error("Order not found for your account");
  }

  res.json({
    success: true,
    data: order,
  });
});

// ======================================
// CUSTOMER: CANCEL ORDER
// ======================================

exports.cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  if (!["pending", "confirmed"].includes(order.orderStatus)) {
    res.status(400);
    throw new Error(
      `Cannot cancel order in "${order.orderStatus}" status`
    );
  }

  // ======================================
  // RESTORE INVENTORY
  // ======================================

  for (const item of order.items || []) {
    if (item.product && item.sku) {
      const stock = await Inventory.findOne({
        product: item.product,
        sku: item.sku,
      });

      if (stock) {
        stock.quantity += Number(item.quantity || 1);

        await stock.save();

        await StockMovement.create({
          product: item.product,
          inventory: stock._id,
          sku: stock.sku,
          type: "RETURN",
          quantity: Number(item.quantity || 1),
          reason: `Order cancelled by customer (${order.orderNumber})`,
          performedBy: req.user._id,
        });
      }
    }
  }

  order.orderStatus = "cancelled";

  if (order.paymentStatus === "paid") {
    order.paymentStatus = "refunded";
  }

  order.trackingInfo = order.trackingInfo || {};

  order.trackingInfo.statusHistory = [
    ...(order.trackingInfo.statusHistory || []),
    {
      status: "cancelled",
      note: req.body.reason || "Cancelled by customer",
      timestamp: new Date(),
    },
  ];

  await order.save();

  // ======================================
  // CUSTOMER NOTIFICATION
  // ======================================

  await Notification.create({
    recipient: req.user._id,
    type: "order",
    title: "Order Cancelled",
    message: `Order ${order.orderNumber} has been cancelled.`,
    referenceType: "order",
    referenceId: order._id,
  });

  res.json({
    success: true,
    message: "Order cancelled successfully",
    data: order,
  });
});

// ======================================
// ADMIN: GET ALL ORDERS
// ======================================

exports.getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .populate("user", "name email phone")
    .populate("items.product", "name slug images brand price")
    .sort({ createdAt: -1 });

  console.log("Admin orders fetched:", orders.length);

  res.status(200).json({
    success: true,
    count: orders.length,
    data: orders,
  });
});

// ======================================
// ADMIN / CUSTOMER: GET SINGLE ORDER
// ======================================

exports.getOrderById = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === "admin"
      ? { _id: req.params.id }
      : {
          _id: req.params.id,
          user: req.user._id,
        };

  const order = await Order.findOne(filter)
    .populate("user", "name email phone")
    .populate("items.product", "name slug images brand price");

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  res.status(200).json({
    success: true,
    data: order,
  });
});

// ======================================
// ADMIN: UPDATE ORDER STATUS
// ======================================

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const allowedStatuses = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "returned",
    "completed",
  ];

  const { orderStatus, paymentStatus, note, estimatedDelivery } = req.body;

  if (orderStatus && !allowedStatuses.includes(orderStatus)) {
    res.status(400);
    throw new Error("Invalid order status");
  }

  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  const previousStatus = order.orderStatus;

  if (orderStatus) {
    order.orderStatus = orderStatus;
  }

  if (paymentStatus && ["pending", "paid", "failed", "refunded"].includes(paymentStatus)) {
    order.paymentStatus = paymentStatus;
  }

  order.trackingInfo = order.trackingInfo || {};

  if (estimatedDelivery) {
    order.trackingInfo.estimatedDelivery = new Date(estimatedDelivery);
  }

  order.trackingInfo.statusHistory =
    order.trackingInfo.statusHistory || [];

  if (orderStatus !== previousStatus || note) {
    order.trackingInfo.statusHistory.push({
      status: order.orderStatus,
      note:
        note ||
        `Status changed from ${previousStatus} to ${order.orderStatus}`,
      timestamp: new Date(),
    });
  }

  await order.save();

  // ======================================
  // NOTIFY CUSTOMER
  // ======================================

  if (order.user) {
    await Notification.create({
      recipient: order.user,
      type: orderStatus === "shipped" ? "shipping" : "order",
      title: `Order ${
        orderStatus.charAt(0).toUpperCase() + orderStatus.slice(1)
      }`,
      message: `Your order ${order.orderNumber} is now ${orderStatus}.`,
      referenceType: "order",
      referenceId: order._id,
    });
  }

  // ======================================
  // RETURN UPDATED ORDER
  // ======================================

  const updatedOrder = await Order.findById(order._id)
    .populate("user", "name email phone")
    .populate("items.product", "name slug images brand price");

  res.status(200).json({
    success: true,
    message: "Order status updated successfully",
    data: updatedOrder,
  });
});
