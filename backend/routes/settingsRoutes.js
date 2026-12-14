const router = require("express").Router();
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const StoreSettings = require("../models/StoreSettings");
const User = require("../models/User");
const asyncHandler = require("../middleware/asyncHandler");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.use(protect, adminOnly);

// GET /api/settings
router.get(
  "/",
  asyncHandler(async (req, res) => {
    let settings = await StoreSettings.findOne();
    if (!settings) {
      settings = await StoreSettings.create({});
    }
    res.json({ success: true, data: settings });
  })
);

// PUT /api/settings
router.put(
  "/",
  asyncHandler(async (req, res) => {
    let settings = await StoreSettings.findOne();
    if (!settings) {
      settings = new StoreSettings({});
    }

    const fields = [
      "shopName",
      "supportEmail",
      "contactPhone",
      "currency",
      "gstNumber",
      "freeShippingAbove",
      "returnWindowDays",
      "shippingPartner",
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) settings[f] = req.body[f];
    });

    await settings.save();
    res.json({
      success: true,
      message: "Store settings saved to database",
      data: settings,
    });
  })
);

// POST /api/settings/change-admin-password
router.post(
  "/change-admin-password",
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword || newPassword.length < 6) {
      res.status(400);
      throw new Error(
        "Current password and new password (min 6 chars) are required"
      );
    }

    const admin = await User.findById(req.user._id).select("+password");
    if (!admin) {
      res.status(404);
      throw new Error("Admin account not found");
    }

    const valid = await bcrypt.compare(currentPassword, admin.password);
    if (!valid) {
      res.status(401);
      throw new Error("Current password is incorrect");
    }

    admin.password = await bcrypt.hash(newPassword, 12);
    await admin.save();

    // Send notification email to thefashionhubmens@gmail.com
    let emailSent = false;
    const smtpUser = (
      process.env.SMTP_USER || "thefashionhubmens@gmail.com"
    ).trim();
    const smtpPass = (process.env.SMTP_PASS || "").trim();

    if (smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({
          from:
            process.env.MAIL_FROM ||
            `The Fashion Hub Mens Wear <${smtpUser}>`,
          to: "thefashionhubmens@gmail.com",
          subject: "Admin Password Changed — The Fashion Hub",
          text: `Your Fashion Hub Admin password was changed on ${new Date().toLocaleString(
            "en-IN"
          )}. New password: ${newPassword}`,
        });
        emailSent = true;
      } catch (err) {
        console.error("Admin password email failed:", err.message);
      }
    }

    res.clearCookie(process.env.COOKIE_NAME || "fh_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    res.json({
      success: true,
      emailSent,
      message: emailSent
        ? "Admin password updated and sent to thefashionhubmens@gmail.com. Please login again."
        : "Admin password updated! Please login again with your new password.",
    });
  })
);

module.exports = router;
