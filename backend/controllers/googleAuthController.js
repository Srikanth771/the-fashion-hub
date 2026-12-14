
const { OAuth2Client } = require("google-auth-library");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// Use the same cookie configuration as authController.js
const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    // 1. Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      !payload.email_verified
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or unverified Google account",
      });
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase().trim();

    // 2. Find existing user
    let user = await User.findOne({
      $or: [
        { googleId },
        { email },
      ],
    });

    if (user) {
      // 3. Prevent account linking to a different Google account
      if (user.googleId && user.googleId !== googleId) {
        return res.status(409).json({
          success: false,
          message: "This email is linked to another Google account",
        });
      }

      // Only link a matching verified Google email
      if (!user.googleId) {
        user.googleId = googleId;
      }

      if (!user.profileImage && payload.picture) {
        user.profileImage = payload.picture;
      }

      if (!user.authProvider) {
        user.authProvider = "google";
      }

      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: "Your account is inactive",
        });
      }

      await user.save();
    } else {
      // 4. Create new customer
      user = await User.create({
        name: payload.name || email.split("@")[0],
        email,
        googleId,
        profileImage: payload.picture || "",
        authProvider: "google",
        role: "customer",
        isActive: true,
        isEmailVerified: true,
      });
    }

    // 5. Generate JWT using existing auth format
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 6. Use the SAME cookie name as existing login
    const cookieName = process.env.COOKIE_NAME || "fh_token";

    res.cookie(
      cookieName,
      token,
      getCookieOptions()
    );

    // 7. Return same response structure as normal login
    return res.status(200).json({
      success: true,
      message: "Google login successful",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isEmailVerified: Boolean(user.isEmailVerified),
        profileImage: user.profileImage,
        createdAt: user.createdAt,
      },
    });

  } catch (error) {
    console.error("Google authentication error:", error);

    return res.status(401).json({
      success: false,
      message: "Google authentication failed",
    });
  }
};
