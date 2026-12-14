const mongoose = require("mongoose");

const adBannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Banner title is required"],
      trim: true,
    },
    subtitle: {
      type: String,
      trim: true,
      default: "",
    },
    imageUrl: {
      type: String,
      required: [true, "Image URL is required"],
      trim: true,
    },
    linkUrl: {
      type: String,
      trim: true,
      default: "/products",
    },
    placement: {
      type: String,
      enum: ["hero", "promo"],
      default: "hero",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AdBanner", adBannerSchema);
