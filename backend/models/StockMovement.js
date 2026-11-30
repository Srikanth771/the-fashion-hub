
const mongoose = require("mongoose");

const stockMovementSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
  inventory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Inventory"
  },
  sku: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ["IN", "OUT", "SALE", "RETURN", "ADJUSTMENT"],
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  reason: String,
  reference: String,
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }
}, {
  timestamps: true
});

module.exports = mongoose.model(
  "StockMovement",
  stockMovementSchema
);
