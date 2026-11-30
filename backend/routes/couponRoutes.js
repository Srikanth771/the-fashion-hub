
const router = require("express").Router();

const couponController = require("../controllers/couponController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.post("/validate", protect, couponController.validateCoupon);

router.get("/", protect, adminOnly, couponController.getCoupons);
router.post("/", protect, adminOnly, couponController.createCoupon);
router.put("/:id", protect, adminOnly, couponController.updateCoupon);
router.delete("/:id", protect, adminOnly, couponController.deleteCoupon);

module.exports = router;
