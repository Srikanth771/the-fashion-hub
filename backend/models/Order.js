
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  orderType: {
    type: String,
    enum: ["online", "in-store"],
    default: "online"
  },
  customer: {
    name: String,
    email: String,
    phone: String
  },
  items: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product"
    },
    name: String,
    sku: String,
    size: String,
    color: String,
    quantity: Number,
    price: Number
  }],
  shippingAddress: {
    name: String,
    phone: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String,
    country: {
      type: String,
      default: "India"
    }
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  discount: {
    type: Number,
    default: 0
  },
  shippingCharge: {
    type: Number,
    default: 0
  },
  tax: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  couponCode: String,
  paymentMethod: {
    type: String,
    enum: ["cod", "cash", "upi", "card", "razorpay", "stripe", "other"],
    default: "cod"
  },
  paymentStatus: {
    type: String,
    enum: ["pending", "paid", "failed", "refunded"],
    default: "pending"
  },
  orderStatus: {
    type: String,
    enum: [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "returned",
      "completed"
    ],
    default: "pending"
  },
  trackingInfo: {
    carrier: {
      type: String,
      default: "Fashion Hub Express"
    },
    trackingNumber: String,
    estimatedDelivery: Date,
    statusHistory: [
      {
        status: String,
        note: String,
        timestamp: {
          type: Date,
          default: Date.now
        }
      }
    ]
  },
  notes: String
}, {
  timestamps: true
});

orderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
