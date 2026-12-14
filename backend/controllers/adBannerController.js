const AdBanner = require("../models/AdBanner");
const asyncHandler = require("../middleware/asyncHandler");

// Public: GET /api/ads/public
exports.getPublicBanners = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.placement) {
    filter.placement = req.query.placement;
  }

  const banners = await AdBanner.find(filter).sort({
    sortOrder: 1,
    createdAt: -1,
  });

  res.status(200).json({
    success: true,
    count: banners.length,
    data: banners,
  });
});

// Admin: GET /api/ads
exports.getAllBanners = asyncHandler(async (req, res) => {
  const banners = await AdBanner.find().sort({
    sortOrder: 1,
    createdAt: -1,
  });

  res.status(200).json({
    success: true,
    count: banners.length,
    data: banners,
  });
});

// Admin: POST /api/ads
exports.createBanner = asyncHandler(async (req, res) => {
  const { title, subtitle, imageUrl, linkUrl, placement, isActive, sortOrder } =
    req.body;

  if (!title || !imageUrl) {
    res.status(400);
    throw new Error("Title and Image URL are required");
  }

  const banner = await AdBanner.create({
    title: title.trim(),
    subtitle: (subtitle || "").trim(),
    imageUrl: imageUrl.trim(),
    linkUrl: (linkUrl || "/products").trim(),
    placement: placement === "promo" ? "promo" : "hero",
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    sortOrder: Number(sortOrder || 0),
  });

  res.status(201).json({
    success: true,
    message: "Banner created successfully",
    data: banner,
  });
});

// Admin: PUT /api/ads/:id
exports.updateBanner = asyncHandler(async (req, res) => {
  const banner = await AdBanner.findById(req.params.id);
  if (!banner) {
    res.status(404);
    throw new Error("Banner not found");
  }

  const fields = [
    "title",
    "subtitle",
    "imageUrl",
    "linkUrl",
    "placement",
    "isActive",
    "sortOrder",
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      banner[f] = req.body[f];
    }
  });

  await banner.save();

  res.status(200).json({
    success: true,
    message: "Banner updated successfully",
    data: banner,
  });
});

// Admin: DELETE /api/ads/:id
exports.deleteBanner = asyncHandler(async (req, res) => {
  const banner = await AdBanner.findByIdAndDelete(req.params.id);
  if (!banner) {
    res.status(404);
    throw new Error("Banner not found");
  }

  res.status(200).json({
    success: true,
    message: "Banner deleted successfully",
  });
});
