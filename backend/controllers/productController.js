
const mongoose = require("mongoose");

const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const Category = require("../models/Category");
const Review = require("../models/Review");

const asyncHandler = require("../middleware/asyncHandler");
const slugify = require("../utils/slugify");

// ============================================
// CHECK VALID MONGODB OBJECT ID
// ============================================
const isValidObjectId = (id) => {
  return (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id)
  );
};

// ============================================
// GENERATE UNIQUE PRODUCT SLUG
// ============================================
const generateUniqueSlug = async (name, excludeId = null) => {
  const baseSlug = slugify(name);

  let slug = baseSlug;
  let count = 1;

  while (true) {
    const filter = { slug };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    const existing = await Product.findOne(filter);

    if (!existing) {
      return slug;
    }

    slug = `${baseSlug}-${count}`;
    count++;
  }
};

// ============================================
// PREPARE PRODUCT VARIANTS
// ============================================
const prepareVariants = (variants = []) => {
  if (!Array.isArray(variants) || variants.length === 0) {
    throw new Error("Please add at least one product variant");
  }

  const skuSet = new Set();

  return variants.map((variant) => {
    const sku = String(variant.sku || "").trim();

    if (!sku) {
      throw new Error("Every product variant must have a SKU");
    }

    if (skuSet.has(sku)) {
      throw new Error(`Duplicate SKU found: ${sku}`);
    }

    skuSet.add(sku);

    const stock = Number(
      variant.stock ?? variant.quantity ?? 0
    );

    if (!Number.isFinite(stock) || stock < 0) {
      throw new Error(`Invalid stock quantity for SKU ${sku}`);
    }

    return {
      sku,
      size: String(variant.size || "").trim(),
      color: String(variant.color || "").trim(),
      stock
    };
  });
};

// ============================================
// CHECK SKU AVAILABILITY
// ============================================
const checkSkuAvailability = async (
  variants,
  productId = null
) => {
  const skus = variants.map((variant) => variant.sku);

  const filter = {
    sku: { $in: skus }
  };

  if (productId) {
    filter.product = { $ne: productId };
  }

  const existing = await Inventory.find(filter).select("sku");

  if (existing.length > 0) {
    throw new Error(
      `These SKU values are already in use: ${existing
        .map((item) => item.sku)
        .join(", ")}`
    );
  }
};

// ============================================
// ATTACH VALID CATEGORIES WITHOUT POPULATE
// ============================================
const attachCategories = async (products) => {
  if (!products.length) {
    return [];
  }

  const validCategoryIds = [
    ...new Set(
      products
        .map((product) => {
          const category = product.category;

          if (!category) return null;

          const id = category.toString();

          return isValidObjectId(id) ? id : null;
        })
        .filter(Boolean)
    )
  ];

  let categories = [];

  if (validCategoryIds.length > 0) {
    categories = await Category.find({
      _id: {
        $in: validCategoryIds.map(
          (id) => new mongoose.Types.ObjectId(id)
        )
      }
    })
      .select("name slug parent icon")
      .lean();
  }

  const categoryMap = new Map(
    categories.map((category) => [
      category._id.toString(),
      category
    ])
  );

  return products.map((product) => {
    const categoryId = product.category
      ? product.category.toString()
      : "";

    const category = isValidObjectId(categoryId)
      ? categoryMap.get(categoryId) || null
      : null;

    return {
      ...product,
      category,
      categoryReferenceInvalid: !category
    };
  });
};

// ============================================
// ATTACH INVENTORY TO PRODUCTS
// ============================================
const attachInventory = async (products) => {
  if (!products.length) {
    return [];
  }

  const productIds = products.map(
    (product) => product._id
  );

  const inventoryRecords = await Inventory.find({
    product: { $in: productIds }
  }).lean();

  const inventoryMap = {};

  inventoryRecords.forEach((item) => {
    inventoryMap[item.sku] = item;
  });

  return products.map((product) => {
    let totalStock = 0;

    const variants = (product.variants || []).map(
      (variant) => {
        const inventory = inventoryMap[variant.sku];

        const quantity = inventory?.quantity || 0;

        const reservedQuantity =
          inventory?.reservedQuantity || 0;

        const availableStock = Math.max(
          0,
          quantity - reservedQuantity
        );

        totalStock += availableStock;

        return {
          ...variant,
          stock: quantity,
          reservedQuantity,
          availableStock
        };
      }
    );

    return {
      ...product,
      variants,
      stock: totalStock
    };
  });
};

// ============================================
// GET ALL PRODUCTS
// ============================================
exports.getProducts = asyncHandler(async (req, res) => {
  const filter =
    req.user?.role === "admin"
      ? {}
      : { isActive: true };

  // Validate category query parameter
  if (req.query.category) {
    if (!isValidObjectId(req.query.category)) {
      res.status(400);
      throw new Error("Invalid category ID in query");
    }

    filter.category = new mongoose.Types.ObjectId(
      req.query.category
    );
  }

  if (req.query.featured === "true") {
    filter.isFeatured = true;
  }

  if (req.query.search) {
    const safeSearch = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (safeSearch) {
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { brand: { $regex: safeSearch, $options: "i" } },
      ];
    }
  }

  const requestedPage = Number(req.query.page) || 1;
  const requestedLimit = Number(req.query.limit) || 100;

  const page = Math.max(1, requestedPage);

  const limit = Math.min(
    100,
    Math.max(1, requestedLimit)
  );

  const [products, total] = await Promise.all([
    // lean() avoids document hydration of malformed legacy
    // category values. We validate category references below.
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter)
  ]);

  // Attach categories safely
  const productsWithCategories =
    await attachCategories(products);

  // Attach inventory and stock
  const formattedProducts =
    await attachInventory(productsWithCategories);

  res.status(200).json({
    success: true,
    count: formattedProducts.length,
    data: formattedProducts,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// ============================================
// GET SINGLE PRODUCT BY ID OR SLUG
// ============================================
exports.getProductBySlug = asyncHandler(
  async (req, res) => {
    const param = String(req.params.slug || "").trim();
    const filter = isValidObjectId(param)
      ? { _id: new mongoose.Types.ObjectId(param) }
      : { slug: param.toLowerCase() };

    if (req.user?.role !== "admin") {
      filter.isActive = true;
    }

    const product = await Product.findOne(filter).lean();

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    const [productWithCategory] =
      await attachCategories([product]);

    const [formattedProduct] =
      await attachInventory([productWithCategory]);

    const reviews = await Review.find({
      product: product._id,
      isApproved: true
    })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .lean();

    const reviewCount = reviews.length;
    const averageRating = reviewCount
      ? Number((reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewCount).toFixed(1))
      : 4.8;

    res.status(200).json({
      success: true,
      data: {
        ...formattedProduct,
        reviewsList: reviews,
        reviewCount,
        rating: averageRating
      }
    });
  }
);

exports.attachCategories = attachCategories;
exports.attachInventory = attachInventory;

// ============================================
// CREATE PRODUCT
// ============================================
exports.createProduct = asyncHandler(
  async (req, res) => {
    const {
      name,
      description,
      category,
      price,
      discountPrice,
      images,
      variants,
      brand,
      isFeatured
    } = req.body;

    if (
      !name ||
      !description ||
      !category ||
      price === undefined
    ) {
      res.status(400);
      throw new Error(
        "Please provide name, description, category and price"
      );
    }

    if (!isValidObjectId(category)) {
      res.status(400);
      throw new Error("Invalid category ID");
    }

    const numericPrice = Number(price);

    const numericDiscount =
      discountPrice === "" ||
      discountPrice === null ||
      discountPrice === undefined
        ? null
        : Number(discountPrice);

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice < 0
    ) {
      res.status(400);
      throw new Error("Please enter a valid product price");
    }

    if (
      numericDiscount !== null &&
      (
        !Number.isFinite(numericDiscount) ||
        numericDiscount < 0
      )
    ) {
      res.status(400);
      throw new Error("Please enter a valid discount price");
    }

    const categoryExists = await Category.findById(category);

    if (!categoryExists) {
      res.status(400);
      throw new Error("Selected category does not exist");
    }

    const preparedVariants = prepareVariants(variants);

    await checkSkuAvailability(preparedVariants);

    const slug = await generateUniqueSlug(name);

    const product = await Product.create({
      name: name.trim(),
      slug,
      description: description.trim(),
      category: new mongoose.Types.ObjectId(category),
      price: numericPrice,
      discountPrice: numericDiscount,
      images: Array.isArray(images) ? images : [],
      variants: preparedVariants.map(
        ({ sku, size, color }) => ({
          sku,
          size,
          color
        })
      ),
      brand: brand || "Fashion Hub",
      isFeatured: Boolean(isFeatured),
      isNewArrival: Boolean(req.body.isNewArrival),
      isBestSeller: Boolean(req.body.isBestSeller),
      isTrending: Boolean(req.body.isTrending),
      showInAllProducts:
        req.body.showInAllProducts !== undefined
          ? Boolean(req.body.showInAllProducts)
          : true,
      colorImages: Array.isArray(req.body.colorImages)
        ? req.body.colorImages
        : [],
      specifications: Array.isArray(req.body.specifications)
        ? req.body.specifications
        : [],
      isActive: true
    });

    try {
      await Inventory.insertMany(
        preparedVariants.map((variant) => ({
          product: product._id,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          quantity: variant.stock,
          reservedQuantity: 0,
          reorderLevel: 5
        }))
      );
    } catch (error) {
      await Inventory.deleteMany({
        product: product._id
      });

      await Product.findByIdAndDelete(product._id);

      throw error;
    }

    const savedProduct = await Product.findById(
      product._id
    ).lean();

    const [productWithCategory] =
      await attachCategories([savedProduct]);

    const [formattedProduct] =
      await attachInventory([productWithCategory]);

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: formattedProduct
    });
  }
);

// ============================================
// UPDATE PRODUCT
// ============================================
exports.updateProduct = asyncHandler(
  async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      res.status(400);
      throw new Error("Invalid product ID");
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    const {
      name,
      description,
      category,
      price,
      discountPrice,
      images,
      variants,
      brand,
      isFeatured,
      isActive
    } = req.body;

    if (category !== undefined) {
      if (!isValidObjectId(category)) {
        res.status(400);
        throw new Error("Invalid category ID");
      }

      const categoryExists =
        await Category.findById(category);

      if (!categoryExists) {
        res.status(400);
        throw new Error("Selected category does not exist");
      }

      product.category =
        new mongoose.Types.ObjectId(category);
    }

    if (name !== undefined) {
      if (!name.trim()) {
        res.status(400);
        throw new Error("Product name cannot be empty");
      }

      product.name = name.trim();

      product.slug = await generateUniqueSlug(
        name,
        product._id
      );
    }

    if (description !== undefined) {
      product.description = description;
    }

    [
      "isNewArrival",
      "isBestSeller",
      "isTrending",
      "showInAllProducts",
    ].forEach((flag) => {
      if (req.body[flag] !== undefined) {
        product[flag] = Boolean(req.body[flag]);
      }
    });

    if (Array.isArray(req.body.colorImages)) {
      product.colorImages = req.body.colorImages;
    }

    if (Array.isArray(req.body.specifications)) {
      product.specifications = req.body.specifications;
    }

    if (price !== undefined) {
      const numericPrice = Number(price);

      if (
        !Number.isFinite(numericPrice) ||
        numericPrice < 0
      ) {
        res.status(400);
        throw new Error("Invalid product price");
      }

      product.price = numericPrice;
    }

    if (discountPrice !== undefined) {
      const numericDiscount =
        discountPrice === "" || discountPrice === null
          ? null
          : Number(discountPrice);

      if (
        numericDiscount !== null &&
        (
          !Number.isFinite(numericDiscount) ||
          numericDiscount < 0
        )
      ) {
        res.status(400);
        throw new Error("Invalid discount price");
      }

      product.discountPrice = numericDiscount;
    }

    if (images !== undefined) {
      product.images = Array.isArray(images)
        ? images
        : [];
    }

    if (brand !== undefined) {
      product.brand = brand;
    }

    if (isFeatured !== undefined) {
      product.isFeatured = Boolean(isFeatured);
    }

    if (isActive !== undefined) {
      product.isActive = Boolean(isActive);
    }

    let preparedVariants = null;

    if (variants !== undefined) {
      preparedVariants = prepareVariants(variants);

      await checkSkuAvailability(
        preparedVariants,
        product._id
      );

      product.variants = preparedVariants.map(
        ({ sku, size, color }) => ({
          sku,
          size,
          color
        })
      );
    }

    await product.save();

    if (preparedVariants) {
      for (const variant of preparedVariants) {
        await Inventory.findOneAndUpdate(
          { sku: variant.sku },
          {
            $set: {
              product: product._id,
              size: variant.size,
              color: variant.color,
              quantity: variant.stock
            },
            $setOnInsert: {
              reservedQuantity: 0,
              reorderLevel: 5
            }
          },
          {
            upsert: true,
            new: true,
            runValidators: true
          }
        );
      }
    }

    const updatedProduct = await Product.findById(
      product._id
    ).lean();

    const [productWithCategory] =
      await attachCategories([updatedProduct]);

    const [formattedProduct] =
      await attachInventory([productWithCategory]);

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: formattedProduct
    });
  }
);

// ============================================
// DELETE PRODUCT - SOFT DELETE
// ============================================
exports.deleteProduct = asyncHandler(
  async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      res.status(400);
      throw new Error("Invalid product ID");
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    product.isActive = false;

    await product.save();

    res.status(200).json({
      success: true,
      message: "Product deleted successfully"
    });
  }
);
