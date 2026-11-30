
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const Inventory = require("../models/Inventory");
const asyncHandler = require("../middleware/asyncHandler");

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
