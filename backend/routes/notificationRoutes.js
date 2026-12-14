
const router = require("express").Router();

const notificationController = require("../controllers/notificationController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/admin", adminOnly, notificationController.getAllAdminNotifications);
router.get("/", notificationController.getNotifications);
router.patch("/read-all", notificationController.markAllAsRead);
router.patch("/:id/read", notificationController.markAsRead);
router.delete("/:id", notificationController.deleteNotification);

module.exports = router;
