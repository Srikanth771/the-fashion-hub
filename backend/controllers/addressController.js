
const Address = require("../models/Address");
const asyncHandler = require("../middleware/asyncHandler");

exports.getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({
    user: req.user._id
  }).sort({
    isDefault: -1,
    createdAt: -1
  });

  res.json({
    success: true,
    data: addresses
  });
});

exports.createAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) {
    await Address.updateMany(
      { user: req.user._id },
      { isDefault: false }
    );
  }

  const address = await Address.create({
    ...req.body,
    user: req.user._id
  });

  res.status(201).json({
    success: true,
    message: "Address added successfully",
    data: address
  });
});

exports.updateAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) {
    await Address.updateMany(
      { user: req.user._id },
      { isDefault: false }
    );
  }

  const address = await Address.findOneAndUpdate(
    {
      _id: req.params.id,
      user: req.user._id
    },
    req.body,
    { new: true, runValidators: true }
  );

  if (!address) {
    res.status(404);
    throw new Error("Address not found");
  }

  res.json({
    success: true,
    data: address
  });
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id
  });

  if (!address) {
    res.status(404);
    throw new Error("Address not found");
  }

  res.json({
    success: true,
    message: "Address deleted successfully"
  });
});
