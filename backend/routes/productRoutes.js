
const router = require("express").Router();

const productController = require("../controllers/productController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

// Public product routes
router.get("/", productController.getProducts);
router.get("/:slug", productController.getProductBySlug);

// Admin product routes
router.post(
  "/",
  protect,
  adminOnly,
  productController.createProduct
);

router.put(
  "/:id",
  protect,
  adminOnly,
  productController.updateProduct
);

router.delete(
  "/:id",
  protect,
  adminOnly,
  productController.deleteProduct
);

module.exports = router;
