
const router = require("express").Router();

const orderController = require("../controllers/orderController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.post("/", protect, orderController.createOrder);
router.get("/mine", protect, orderController.getMyOrders);

router.get("/", protect, adminOnly, orderController.getAllOrders);
router.get("/:id", protect, orderController.getOrderById);

router.patch(
  "/:id/status",
  protect,
  adminOnly,
  orderController.updateOrderStatus
);

module.exports = router;
