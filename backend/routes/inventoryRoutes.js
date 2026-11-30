
const router = require("express").Router();

const inventoryController = require("../controllers/inventoryController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.use(protect, adminOnly);

router.get("/", inventoryController.getInventory);
router.post("/", inventoryController.createInventory);
router.patch("/:id/adjust", inventoryController.adjustStock);
router.get("/movements", inventoryController.getStockMovements);

module.exports = router;
