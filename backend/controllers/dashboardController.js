
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const Inventory = require("../models/Inventory");
const Address = require("../models/Address");
const Wishlist = require("../models/Wishlist");
const Cart = require("../models/Cart");
const Payment = require("../models/Payment");
const Notification = require("../models/Notification");
const Review = require("../models/Review");
const asyncHandler = require("../middleware/asyncHandler");
const { attachCategories, attachInventory } = require("./productController");

exports.getDashboardSummary = asyncHandler(async (req, res) => {
  const [
    totalOrders,
    totalCustomers,
    totalProducts,
    inventory,
    revenue,
    lowStockItems,
    outOfStockItems
  ] = await Promise.all([
    Order.countDocuments(),

    User.countDocuments({
      role: "customer"
    }),

    Product.countDocuments({
      isActive: true
    }),

    Inventory.aggregate([
      {
        $group: {
          _id: null,
          units: {
            $sum: "$quantity"
          }
        }
      }
    ]),

    Order.aggregate([
      {
        $match: {
          paymentStatus: "paid"
        }
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: "$totalAmount"
          }
        }
      }
    ]),

    Inventory.countDocuments({
      $expr: {
        $and: [
          {
            $gt: [
              { $subtract: ["$quantity", "$reservedQuantity"] },
              0
            ]
          },
          {
            $lte: [
              { $subtract: ["$quantity", "$reservedQuantity"] },
              "$reorderLevel"
            ]
          }
        ]
      }
    }),

    Inventory.countDocuments({
      $expr: {
        $lte: [
          { $subtract: ["$quantity", "$reservedQuantity"] },
          0
        ]
      }
    })
  ]);

  res.json({
    success: true,
    data: {
      totalRevenue: revenue[0]?.total || 0,
      totalOrders,
      totalCustomers,
      totalProducts,
      totalUnits: inventory[0]?.units || 0,
      lowStockItems,
      outOfStockItems
    }
  });
});

exports.getBuyerDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [
    orders,
    addresses,
    wishlistDoc,
    cartDoc,
    payments,
    unreadNotificationsCount,
    reviewCount,
    rawProducts
  ] = await Promise.all([
    Order.find({ user: userId })
      .populate("items.product", "name slug images brand")
      .sort({ createdAt: -1 }),
    Address.find({ user: userId }).sort({ isDefault: -1, createdAt: -1 }),
    Wishlist.findOne({ user: userId }).populate("products"),
    Cart.findOne({ user: userId }),
    Payment.find({ user: userId })
      .populate("order", "orderNumber totalAmount orderStatus paymentMethod createdAt")
      .sort({ createdAt: -1 }),
    Notification.countDocuments({ recipient: userId, isRead: false }),
    Review.countDocuments({ user: userId }),
    Product.find({ isActive: true }).sort({ isFeatured: -1, createdAt: -1 }).limit(8).lean()
  ]);

  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) =>
    ["pending", "confirmed", "processing", "shipped"].includes(o.orderStatus)
  ).length;
  const completedOrders = orders.filter((o) =>
    ["delivered", "completed"].includes(o.orderStatus)
  ).length;
  const cancelledOrders = orders.filter((o) => o.orderStatus === "cancelled").length;
  const totalSpent = Number(
    orders
      .filter((o) => o.orderStatus !== "cancelled")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0)
      .toFixed(2)
  );

  const wishlistPlain = (wishlistDoc?.products || [])
    .filter((p) => p && p._id && p.isActive !== false)
    .map((p) => (p.toObject ? p.toObject() : p));
  const wishlistWithCats = wishlistPlain.length ? await attachCategories(wishlistPlain) : [];
  const wishlistProducts = wishlistWithCats.length ? await attachInventory(wishlistWithCats) : [];

  const recommendedWithCats = rawProducts.length ? await attachCategories(rawProducts) : [];
  const recommendedProducts = recommendedWithCats.length
    ? await attachInventory(recommendedWithCats)
    : [];

  const cartCount = (cartDoc?.items || []).reduce((sum, item) => sum + (item.quantity || 1), 0);

  res.json({
    success: true,
    data: {
      user: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        isEmailVerified: Boolean(req.user.isEmailVerified),
        savedPaymentMethods: req.user.savedPaymentMethods || [],
        createdAt: req.user.createdAt
      },
      stats: {
        totalOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalSpent,
        wishlistCount: wishlistProducts.length,
        addressCount: addresses.length,
        unreadNotificationsCount,
        cartCount,
        reviewCount
      },
      recentOrders: orders.slice(0, 5),
      orders,
      addresses,
      wishlist: wishlistProducts,
      payments,
      recommendedProducts
    }
  });
});
