
const router = require("express").Router();

const reviewController = require("../controllers/reviewController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.get("/product/:productId", reviewController.getProductReviews);
router.post("/", protect, reviewController.createReview);

router.get("/", protect, adminOnly, reviewController.getAllReviews);

router.patch(
  "/:id/moderate",
  protect,
  adminOnly,
  reviewController.moderateReview
);

module.exports = router;
