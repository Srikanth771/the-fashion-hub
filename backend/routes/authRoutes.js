
const router = require("express").Router();

const authController = require("../controllers/authController");
const googleAuthController = require("../controllers/googleAuthController");

const { protect } = require("../middleware/authMiddleware");

// Public routes
router.post("/register", authController.register);
router.post("/login", authController.login);

router.post(
  "/google",
  googleAuthController.googleLogin
);

router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);

// Protected routes
router.get("/me", protect, authController.getMe);
router.put("/profile", protect, authController.updateProfile);
router.post("/verify-email", protect, authController.verifyEmail);
router.put("/change-password", protect, authController.changePassword);

router.get("/payment-methods", protect, authController.getPaymentMethods);
router.post("/payment-methods", protect, authController.addPaymentMethod);
router.patch(
  "/payment-methods/:methodId/default",
  protect,
  authController.setDefaultPaymentMethod
);
router.delete(
  "/payment-methods/:methodId",
  protect,
  authController.deletePaymentMethod
);

router.post("/logout", protect, authController.logout);

module.exports = router;
