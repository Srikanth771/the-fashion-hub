
const mongoose = require("mongoose");

const variantSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      trim: true
    },
    size: {
      type: String,
      trim: true,
      default: ""
    },
    color: {
      type: String,
      trim: true,
      default: ""
    }
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true
    },

    brand: {
      type: String,
      default: "Fashion Hub",
      trim: true
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    discountPrice: {
      type: Number,
      min: 0,
      default: null
    },

    images: {
      type: [String],
      default: []
    },

    variants: {
      type: [variantSchema],
      default: []
    },

    isFeatured: {
      type: Boolean,
      default: false
    },

    isNewArrival: {
      type: Boolean,
      default: false
    },

    isBestSeller: {
      type: Boolean,
      default: false
    },

    isTrending: {
      type: Boolean,
      default: false
    },

    showInAllProducts: {
      type: Boolean,
      default: true
    },

    colorImages: {
      type: [
        {
          color: { type: String, trim: true },
          hex: { type: String, trim: true, default: "#000000" },
          image: { type: String, trim: true },
        },
      ],
      default: [],
    },

    specifications: {
      type: [
        {
          key: { type: String, trim: true },
          value: { type: String, trim: true },
        },
      ],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

productSchema.index({
  name: "text",
  description: "text"
});

productSchema.index({
  category: 1,
  isActive: 1
});

module.exports =
  mongoose.models.Product ||
  mongoose.model("Product", productSchema);
