
const Inventory = require("../models/Inventory");
const StockMovement = require("../models/StockMovement");
const asyncHandler = require("../middleware/asyncHandler");

exports.getInventory = asyncHandler(async (req, res) => {
  const data = await Inventory.find()
    .populate("product", "name images")
    .sort({ updatedAt: -1 });

  res.json({
    success: true,
    data
  });
});

exports.createInventory = asyncHandler(async (req, res) => {
  const item = await Inventory.create(req.body);

  res.status(201).json({
    success: true,
    message: "Inventory created",
    data: item
  });
});

exports.adjustStock = asyncHandler(async (req, res) => {
  const { quantity, type, reason } = req.body;

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    !["IN", "OUT", "ADJUSTMENT"].includes(type)
  ) {
    res.status(400);
    throw new Error("Invalid stock adjustment details");
  }

  const item = await Inventory.findById(req.params.id);

  if (!item) {
    res.status(404);
    throw new Error("Inventory item not found");
  }

  if (type === "IN") {
    item.quantity += quantity;
  } else if (type === "OUT") {
    const available = item.quantity - item.reservedQuantity;

    if (available < quantity) {
      res.status(400);
      throw new Error("Insufficient stock");
    }

    item.quantity -= quantity;
  } else {
    if (quantity < item.reservedQuantity) {
      res.status(400);
      throw new Error("Cannot reduce stock below reserved quantity");
    }

    item.quantity = quantity;
  }

  await item.save();

  await StockMovement.create({
    product: item.product,
    inventory: item._id,
    sku: item.sku,
    type,
    quantity,
    reason,
    performedBy: req.user._id
  });

  res.json({
    success: true,
    message: "Stock updated successfully",
    data: item
  });
});

exports.getStockMovements = asyncHandler(async (req, res) => {
  const movements = await StockMovement.find()
    .populate("product", "name")
    .populate("performedBy", "name")
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({
    success: true,
    data: movements
  });
});
