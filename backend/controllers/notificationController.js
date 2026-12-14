
const Notification = require("../models/Notification");
const asyncHandler = require("../middleware/asyncHandler");

exports.getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({
    recipient: req.user._id
  }).sort({ createdAt: -1 }).limit(100);

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false
  });

  res.json({
    success: true,
    unreadCount,
    data: notifications
  });
});

exports.markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: req.params.id,
      recipient: req.user._id
    },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    res.status(404);
    throw new Error("Notification not found");
  }

  res.json({
    success: true,
    data: notification
  });
});

exports.markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    {
      recipient: req.user._id,
      isRead: false
    },
    { isRead: true }
  );

  res.json({
    success: true,
    message: "All notifications marked as read"
  });
});

exports.deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    recipient: req.user._id
  });

  if (!notification) {
    res.status(404);
    throw new Error("Notification not found");
  }

  res.json({
    success: true,
    message: "Notification deleted"
  });
});

exports.getAllAdminNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find()
    .populate("recipient", "name email")
    .sort({ createdAt: -1 })
    .limit(100);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  res.json({
    success: true,
    unreadCount,
    data: notifications,
  });
});
