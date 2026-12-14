const mongoose = require("mongoose");

const storeSettingsSchema = new mongoose.Schema(
  {
    shopName: { type: String, default: "The Fashion Hub", trim: true },
    supportEmail: {
      type: String,
      default: "thefashionhubmens@gmail.com",
      trim: true,
    },
    contactPhone: { type: String, default: "+91 6309382716", trim: true },
    currency: { type: String, default: "INR (₹) - Indian Rupee", trim: true },
    gstNumber: { type: String, default: "", trim: true },
    freeShippingAbove: { type: Number, default: 999 },
    returnWindowDays: { type: Number, default: 14 },
    shippingPartner: { type: String, default: "Delhivery", trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StoreSettings", storeSettingsSchema);
