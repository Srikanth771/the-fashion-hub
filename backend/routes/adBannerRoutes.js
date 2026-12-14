const router = require("express").Router();
const { protect, adminOnly } = require("../middleware/authMiddleware");
const adBannerController = require("../controllers/adBannerController");

router.get("/public", adBannerController.getPublicBanners);
router.get("/", protect, adminOnly, adBannerController.getAllBanners);
router.post("/", protect, adminOnly, adBannerController.createBanner);
router.put("/:id", protect, adminOnly, adBannerController.updateBanner);
router.delete("/:id", protect, adminOnly, adBannerController.deleteBanner);

module.exports = router;
