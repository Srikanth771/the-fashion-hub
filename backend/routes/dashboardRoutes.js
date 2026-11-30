
const router = require("express").Router();

const dashboardController = require("../controllers/dashboardController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.get(
  "/summary",
  protect,
  adminOnly,
  dashboardController.getDashboardSummary
);

module.exports = router;
