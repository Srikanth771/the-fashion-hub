
const mongoose = require("mongoose");

const Category = require("../models/Category");
const asyncHandler = require("../middleware/asyncHandler");
const slugify = require("../utils/slugify");

// ============================================
// GET ALL CATEGORIES
// ============================================
exports.getCategories = asyncHandler(async (req, res) => {
  const filter =
    req.user?.role === "admin"
      ? {}
      : { isActive: true };

  const categories = await Category.find(filter)
    .populate("parent", "name slug")
    .sort({
      sortOrder: 1,
      name: 1
    });

  res.status(200).json({
    success: true,
    count: categories.length,
    data: categories
  });
});

// ============================================
// GET CATEGORY BY SLUG
// ============================================
exports.getCategoryBySlug = asyncHandler(async (req, res) => {
  const filter = {
    slug: req.params.slug
  };

  if (req.user?.role !== "admin") {
    filter.isActive = true;
  }

  const category = await Category.findOne(filter)
    .populate("parent", "name slug");

  if (!category) {
    res.status(404);
    throw new Error("Category not found");
  }

  res.status(200).json({
    success: true,
    data: category
  });
});

// ============================================
// CREATE CATEGORY OR SUBCATEGORY
// ============================================
exports.createCategory = asyncHandler(async (req, res) => {
  const {
    name,
    parent,
    icon,
    isActive,
    sortOrder
  } = req.body;

  if (!name || !name.trim()) {
    res.status(400);
    throw new Error("Category name is required");
  }

  // Validate parent category when creating a subcategory
  if (parent) {
    if (!mongoose.Types.ObjectId.isValid(parent)) {
      res.status(400);
      throw new Error("Invalid parent category ID");
    }

    const parentCategory = await Category.findById(parent);

    if (!parentCategory) {
      res.status(404);
      throw new Error("Parent category not found");
    }

    if (parentCategory.parent) {
      res.status(400);
      throw new Error(
        "Subcategories cannot have another subcategory as their parent"
      );
    }
  }

  // Generate slug
  const baseSlug = slugify(name.trim());

  // Avoid duplicate slugs
  let slug = baseSlug;
  let counter = 1;

  while (await Category.exists({ slug })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  const category = await Category.create({
    name: name.trim(),
    slug,
    parent: parent || null,
    icon: icon || "Package",
    isActive: isActive !== undefined ? isActive : true,
    sortOrder: Number(sortOrder) || 0
  });

  res.status(201).json({
    success: true,
    message: parent
      ? "Subcategory created successfully"
      : "Category created successfully",
    data: category
  });
});

// ============================================
// UPDATE CATEGORY
// ============================================
exports.updateCategory = asyncHandler(async (req, res) => {
  const {
    name,
    parent,
    icon,
    isActive,
    sortOrder
  } = req.body;

  const category = await Category.findById(req.params.id);

  if (!category) {
    res.status(404);
    throw new Error("Category not found");
  }

  if (name !== undefined) {
    if (!name.trim()) {
      res.status(400);
      throw new Error("Category name cannot be empty");
    }

    category.name = name.trim();

    const baseSlug = slugify(name.trim());
    let slug = baseSlug;
    let counter = 1;

    while (
      await Category.exists({
        slug,
        _id: { $ne: category._id }
      })
    ) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    category.slug = slug;
  }

  if (parent !== undefined) {
    if (parent === null || parent === "") {
      category.parent = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(parent)) {
        res.status(400);
        throw new Error("Invalid parent category ID");
      }

      if (parent.toString() === category._id.toString()) {
        res.status(400);
        throw new Error("A category cannot be its own parent");
      }

      const parentCategory = await Category.findById(parent);

      if (!parentCategory) {
        res.status(404);
        throw new Error("Parent category not found");
      }

      if (parentCategory.parent) {
        res.status(400);
        throw new Error(
          "Subcategories cannot have another subcategory as their parent"
        );
      }

      category.parent = parent;
    }
  }

  if (icon !== undefined) {
    category.icon = icon;
  }

  if (isActive !== undefined) {
    category.isActive = isActive;
  }

  if (sortOrder !== undefined) {
    category.sortOrder = Number(sortOrder);
  }

  await category.save();

  res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: category
  });
});

// ============================================
// DELETE CATEGORY
// ============================================
exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    res.status(404);
    throw new Error("Category not found");
  }

  // Prevent deleting a parent category while it has children
  const childCategories = await Category.countDocuments({
    parent: category._id
  });

  if (childCategories > 0) {
    res.status(400);
    throw new Error(
      "Please delete or move its subcategories before deleting this category"
    );
  }

  await Category.findByIdAndDelete(category._id);

  res.status(200).json({
    success: true,
    message: "Category deleted successfully"
  });
});
