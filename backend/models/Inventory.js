
const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    size: {
      type: String,
      default: ""
    },

    color: {
      type: String,
      default: ""
    },

    quantity: {
      type: Number,
      default: 0,
      min: 0
    },

    reservedQuantity: {
      type: Number,
      default: 0,
      min: 0
    },

    reorderLevel: {
      type: Number,
      default: 5,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

inventorySchema.virtual("availableQuantity").get(function () {
  return Math.max(0, this.quantity - this.reservedQuantity);
});

inventorySchema.set("toJSON", { virtuals: true });
inventorySchema.set("toObject", { virtuals: true });

inventorySchema.index({ product: 1 });
inventorySchema.index({ product: 1, sku: 1 });

module.exports = mongoose.model("Inventory", inventorySchema);
