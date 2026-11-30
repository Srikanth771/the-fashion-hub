
const router = require("express").Router();

const addressController = require("../controllers/addressController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/", addressController.getAddresses);
router.post("/", addressController.createAddress);
router.put("/:id", addressController.updateAddress);
router.delete("/:id", addressController.deleteAddress);

module.exports = router;
