
const router = require("express").Router();

const cartController = require("../controllers/cartController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/", cartController.getCart);
router.post("/items", cartController.addToCart);
router.patch("/items/:itemId", cartController.updateCartItem);
router.delete("/items/:itemId", cartController.removeCartItem);
router.delete("/", cartController.clearCart);

module.exports = router;
