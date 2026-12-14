
const router = require("express").Router();

const paymentController = require("../controllers/paymentController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.post("/record", protect, paymentController.createPayment);
router.get("/mine", protect, paymentController.getMyPayments);
router.get("/", protect, adminOnly, paymentController.getPayments);

module.exports = router;
