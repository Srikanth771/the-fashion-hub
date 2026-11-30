
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  gateway: {
    type: String,
    enum: ["razorpay", "stripe", "cash", "upi", "manual"],
    required: true
  },
  gatewayOrderId: String,
  gatewayPaymentId: String,
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: "INR"
  },
  status: {
    type: String,
    enum: [
      "created",
      "pending",
      "success",
      "failed",
      "refunded"
    ],
    default: "created"
  },
  rawResponse: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

module.exports = mongoose.model("Payment", paymentSchema);
