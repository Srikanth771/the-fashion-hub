
const router = require("express").Router();

const orderController = require("../controllers/orderController");
const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

// Customer order routes
router.post("/", protect, orderController.createOrder);
router.get("/mine", protect, orderController.getMyOrders);
router.get("/track/:orderNumber", protect, orderController.trackOrder);
router.patch("/:id/cancel", protect, orderController.cancelOrder);

// Admin order routes
router.get("/", protect, adminOnly, orderController.getAllOrders);
router.get("/:id", protect, orderController.getOrderById);

router.patch(
  "/:id/status",
  protect,
  adminOnly,
  orderController.updateOrderStatus
);

module.exports = router;
