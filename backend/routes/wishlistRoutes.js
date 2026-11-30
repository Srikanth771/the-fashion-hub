
const router = require("express").Router();

const wishlistController = require("../controllers/wishlistController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/", wishlistController.getWishlist);
router.post("/", wishlistController.addToWishlist);
router.delete("/:productId", wishlistController.removeFromWishlist);

module.exports = router;
