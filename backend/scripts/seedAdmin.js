require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
})
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const seedAdmin = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from .env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully");
    console.log("Database:", mongoose.connection.name);

    if (mongoose.connection.name !== "thefashionhub") {
      throw new Error("Connected to the wrong database");
    }

    const email = (process.env.ADMIN_EMAIL || "")
      .toLowerCase()
      .trim();

    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password || password.length < 12) {
      throw new Error(
        "Set ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters) in .env"
      );
    }

    let admin = await User.findOne({ email }).select("+password");

    const hashedPassword = await bcrypt.hash(password, 12);

    if (admin) {
      admin.name =
        process.env.ADMIN_NAME || admin.name || "Fashion Hub Admin";

      admin.password = hashedPassword;
      admin.role = "admin";
      admin.isActive = true;
      admin.authProvider = "local";

      await admin.save();

      console.log("Existing account updated successfully as admin");
    } else {
      admin = await User.create({
        name: process.env.ADMIN_NAME || "Fashion Hub Admin",
        email,
        password: hashedPassword,
        role: "admin",
        isActive: true,
        isEmailVerified: true,
        authProvider: "local",
      });

      console.log("Admin account created successfully");
    }

    console.log("--------------------------------");
    console.log("Admin Email:", admin.email);
    console.log("Admin Role:", admin.role);
    console.log("Admin Active:", admin.isActive);
    console.log("--------------------------------");

  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

seedAdmin();
