require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Address = require("../models/Address");
const Payment = require("../models/Payment");
const Wishlist = require("../models/Wishlist");
const Cart = require("../models/Cart");
const Review = require("../models/Review");
const Notification = require("../models/Notification");
const Coupon = require("../models/Coupon");

async function seedBuyerForUser(user, products) {
  if (!user || !products.length) return;

  console.log(`\nSeeding buyer data for: ${user.name} (${user.email})`);

  if (!user.savedPaymentMethods || user.savedPaymentMethods.length === 0) {
    const emailPrefix = user.email.split("@")[0].replace(/[^a-z0-9]/gi, "").slice(0, 12) || "buyer";
    user.savedPaymentMethods = [
      {
        type: "upi",
        label: "Primary UPI",
        details: `${emailPrefix}@okicici`,
        holderName: user.name,
        isDefault: true,
      },
      {
        type: "card",
        label: "HDFC Bank Visa",
        details: "•••• •••• •••• 4821",
        holderName: user.name,
        expiry: "09/29",
        isDefault: false,
      },
    ];
    await user.save();
  }

  const existingAddresses = await Address.countDocuments({ user: user._id });
  let defaultAddr;
  if (existingAddresses === 0) {
    const createdAddrs = await Address.insertMany([
      {
        user: user._id,
        fullName: user.name,
        phone: user.phone || "9876543210",
        addressLine1: "Flat 402, Lotus Residency, Madhapur",
        addressLine2: "Near Hitech City Metro Station",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500081",
        country: "India",
        isDefault: true,
      },
      {
        user: user._id,
        fullName: user.name,
        phone: user.phone || "9876543210",
        addressLine1: "Plot 18, New Jewellery Market Road",
        addressLine2: "Bhainsa, Nirmal District",
        city: "Bhainsa",
        state: "Telangana",
        pincode: "504103",
        country: "India",
        isDefault: false,
      },
    ]);
    defaultAddr = createdAddrs[0];
    console.log("  Added 2 addresses");
  } else {
    defaultAddr = await Address.findOne({ user: user._id });
  }

  const existingOrders = await Order.countDocuments({ user: user._id });
  if (existingOrders === 0 && products.length >= 4) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const p0 = products[0];
    const p1 = products[1];
    const p2 = products[2];
    const p3 = products[3];
    const p4 = products[4] || products[0];

    const shippingAddr = {
      name: defaultAddr?.fullName || user.name,
      phone: defaultAddr?.phone || user.phone || "9876543210",
      addressLine1: defaultAddr?.addressLine1 || "Madhapur, Hitech City",
      addressLine2: defaultAddr?.addressLine2 || "",
      city: defaultAddr?.city || "Hyderabad",
      state: defaultAddr?.state || "Telangana",
      pincode: defaultAddr?.pincode || "500081",
      country: "India",
    };

    const userSuffix = user._id.toString().slice(-4).toUpperCase();

    const makeItem = (p, qty = 1) => ({
      product: p._id,
      name: p.name,
      sku: p.variants?.[0]?.sku || `SKU-${p._id.toString().slice(-6)}`,
      size: p.variants?.[0]?.size || "L",
      color: p.variants?.[0]?.color || "Black",
      quantity: qty,
      price: p.discountPrice ?? p.price,
    });

    const sampleOrders = [
      {
        orderNumber: `FH-2026-${userSuffix}01`,
        user: user._id,
        orderType: "online",
        customer: { name: user.name, email: user.email, phone: user.phone },
        items: [makeItem(p0, 2), makeItem(p1, 1)],
        shippingAddress: shippingAddr,
        subtotal: (p0.discountPrice ?? p0.price) * 2 + (p1.discountPrice ?? p1.price),
        discount: 200,
        shippingCharge: 0,
        tax: 0,
        totalAmount: (p0.discountPrice ?? p0.price) * 2 + (p1.discountPrice ?? p1.price) - 200,
        couponCode: "FASHION20",
        paymentMethod: "upi",
        paymentStatus: "paid",
        orderStatus: "delivered",
        createdAt: new Date(now - 18 * day),
        trackingInfo: {
          carrier: "Fashion Hub Express",
          trackingNumber: `TRK-${userSuffix}01`,
          estimatedDelivery: new Date(now - 14 * day),
          statusHistory: [
            { status: "pending", note: "Order placed", timestamp: new Date(now - 18 * day) },
            { status: "confirmed", note: "Payment verified via UPI", timestamp: new Date(now - 18 * day + 3600000) },
            { status: "processing", note: "Packed at Hyderabad warehouse", timestamp: new Date(now - 17 * day) },
            { status: "shipped", note: "Dispatched with Fashion Hub Express", timestamp: new Date(now - 16 * day) },
            { status: "delivered", note: "Delivered to recipient", timestamp: new Date(now - 14 * day) },
          ],
        },
      },
      {
        orderNumber: `FH-2026-${userSuffix}02`,
        user: user._id,
        orderType: "online",
        customer: { name: user.name, email: user.email, phone: user.phone },
        items: [makeItem(p2, 1), makeItem(p3, 1)],
        shippingAddress: shippingAddr,
        subtotal: (p2.discountPrice ?? p2.price) + (p3.discountPrice ?? p3.price),
        discount: 0,
        shippingCharge: 0,
        tax: 0,
        totalAmount: (p2.discountPrice ?? p2.price) + (p3.discountPrice ?? p3.price),
        paymentMethod: "card",
        paymentStatus: "paid",
        orderStatus: "completed",
        createdAt: new Date(now - 10 * day),
        trackingInfo: {
          carrier: "BlueDart Priority",
          trackingNumber: `TRK-${userSuffix}02`,
          estimatedDelivery: new Date(now - 6 * day),
          statusHistory: [
            { status: "pending", note: "Order placed", timestamp: new Date(now - 10 * day) },
            { status: "confirmed", note: "Card payment confirmed", timestamp: new Date(now - 10 * day + 1800000) },
            { status: "shipped", note: "In transit", timestamp: new Date(now - 8 * day) },
            { status: "completed", note: "Order delivered & completed", timestamp: new Date(now - 6 * day) },
          ],
        },
      },
      {
        orderNumber: `FH-2026-${userSuffix}03`,
        user: user._id,
        orderType: "online",
        customer: { name: user.name, email: user.email, phone: user.phone },
        items: [makeItem(p4, 1)],
        shippingAddress: shippingAddr,
        subtotal: p4.discountPrice ?? p4.price,
        discount: 0,
        shippingCharge: 0,
        tax: 0,
        totalAmount: p4.discountPrice ?? p4.price,
        paymentMethod: "razorpay",
        paymentStatus: "paid",
        orderStatus: "shipped",
        createdAt: new Date(now - 2 * day),
        trackingInfo: {
          carrier: "Fashion Hub Express",
          trackingNumber: `TRK-${userSuffix}03`,
          estimatedDelivery: new Date(now + 2 * day),
          statusHistory: [
            { status: "pending", note: "Order placed", timestamp: new Date(now - 2 * day) },
            { status: "confirmed", note: "Payment verified", timestamp: new Date(now - 2 * day + 2000000) },
            { status: "processing", note: "Quality checked & packed", timestamp: new Date(now - 1 * day) },
            { status: "shipped", note: "Out for hub transit to Hyderabad", timestamp: new Date(now - 12 * 3600000) },
          ],
        },
      },
      {
        orderNumber: `FH-2026-${userSuffix}04`,
        user: user._id,
        orderType: "online",
        customer: { name: user.name, email: user.email, phone: user.phone },
        items: [makeItem(p1, 2)],
        shippingAddress: shippingAddr,
        subtotal: (p1.discountPrice ?? p1.price) * 2,
        discount: 0,
        shippingCharge: 0,
        tax: 0,
        totalAmount: (p1.discountPrice ?? p1.price) * 2,
        paymentMethod: "cod",
        paymentStatus: "pending",
        orderStatus: "pending",
        createdAt: new Date(now - 4 * 3600000),
        trackingInfo: {
          carrier: "Fashion Hub Express",
          trackingNumber: `TRK-${userSuffix}04`,
          estimatedDelivery: new Date(now + 4 * day),
          statusHistory: [
            { status: "pending", note: "Order placed (Cash on Delivery)", timestamp: new Date(now - 4 * 3600000) },
          ],
        },
      },
    ];

    const createdOrders = await Order.insertMany(sampleOrders);
    console.log(`  Added ${createdOrders.length} orders`);

    const paidOrders = createdOrders.filter((o) => o.paymentStatus === "paid");
    if (paidOrders.length) {
      await Payment.insertMany(
        paidOrders.map((ord, idx) => ({
          order: ord._id,
          user: user._id,
          gateway: ord.paymentMethod === "upi" ? "upi" : "razorpay",
          gatewayOrderId: `gw_${ord.orderNumber}`,
          gatewayPaymentId: `pay_${userSuffix}_${idx + 1}`,
          amount: ord.totalAmount,
          currency: "INR",
          status: "success",
          createdAt: ord.createdAt,
        }))
      );
      console.log(`  Added ${paidOrders.length} payments`);
    }
  }

  const existingWishlist = await Wishlist.findOne({ user: user._id });
  if (!existingWishlist || existingWishlist.products.length === 0) {
    await Wishlist.findOneAndUpdate(
      { user: user._id },
      { $set: { products: products.slice(0, 4).map((p) => p._id) } },
      { upsert: true }
    );
    console.log("  Seeded wishlist with 4 products");
  }

  const existingCart = await Cart.findOne({ user: user._id });
  if (!existingCart || existingCart.items.length === 0) {
    const p = products[0];
    const v = p.variants?.[0] || { sku: "DEFAULT-SKU", size: "L", color: "Black" };
    await Cart.findOneAndUpdate(
      { user: user._id },
      {
        $set: {
          items: [
            {
              product: p._id,
              sku: v.sku,
              size: v.size,
              color: v.color,
              quantity: 1,
              price: p.discountPrice ?? p.price,
            },
          ],
        },
      },
      { upsert: true }
    );
    console.log("  Seeded cart with 1 product");
  }

  const existingReviews = await Review.countDocuments({ user: user._id });
  if (existingReviews === 0 && products.length >= 2) {
    await Review.insertMany([
      {
        user: user._id,
        product: products[0]._id,
        rating: 5,
        comment: "Superb fabric quality and clean tailoring. Fits true to size!",
        isApproved: true,
      },
      {
        user: user._id,
        product: products[1]._id,
        rating: 4,
        comment: "Very comfortable everyday wear and fast doorstep delivery.",
        isApproved: true,
      },
    ]);
    console.log("  Seeded 2 product reviews");
  }

  const existingNotifications = await Notification.countDocuments({ recipient: user._id });
  if (existingNotifications === 0) {
    await Notification.insertMany([
      {
        recipient: user._id,
        type: "shipping",
        title: "Order Shipped!",
        message: "Your latest order is in transit with Fashion Hub Express.",
        isRead: false,
      },
      {
        recipient: user._id,
        type: "payment",
        title: "Payment Confirmed",
        message: "Your UPI/Card payment was verified and receipt is available in Statements.",
        isRead: false,
      },
      {
        recipient: user._id,
        type: "offer",
        title: "Exclusive Member Coupon",
        message: "Use code FASHION20 at checkout to get 20% off orders above ₹999!",
        isRead: true,
      },
    ]);
    console.log("  Seeded 3 notifications");
  }
}

async function main() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in backend/.env");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB:", mongoose.connection.name);

    // Ensure coupon FASHION20 exists
    await Coupon.findOneAndUpdate(
      { code: "FASHION20" },
      {
        $setOnInsert: {
          code: "FASHION20",
          discountType: "percentage",
          discountValue: 20,
          minimumOrderAmount: 999,
          maximumDiscount: 500,
          usageLimit: 500,
          usedCount: 0,
          isActive: true,
          expiryDate: new Date("2027-12-31T23:59:59Z"),
        },
      },
      { upsert: true }
    );

    const products = await Product.find({ isActive: true }).limit(10);
    if (!products.length) {
      throw new Error("No products found in DB. Run seedProducts.js first.");
    }

    // Ensure demo buyer account exists
    let demoBuyer = await User.findOne({ email: "buyer@fashionhub.com" });
    if (!demoBuyer) {
      const hashedPassword = await bcrypt.hash("Buyer@123", 12);
      demoBuyer = await User.create({
        name: "Aarav Sharma",
        email: "buyer@fashionhub.com",
        phone: "9876543210",
        password: hashedPassword,
        role: "customer",
        isActive: true,
        isEmailVerified: true,
      });
      console.log("Created demo buyer account: buyer@fashionhub.com / Buyer@123");
    }

    const customers = await User.find({ role: "customer", isActive: true }).lean();
    for (const rawCustomer of customers) {
      if (!mongoose.Types.ObjectId.isValid(String(rawCustomer._id))) {
        console.log(`Skipping malformed legacy user doc (${rawCustomer.email})`);
        continue;
      }
      const customer = await User.findById(rawCustomer._id);
      await seedBuyerForUser(customer, products);
    }

    console.log("\nBuyer dashboard seeding completed!");
  } catch (err) {
    console.error("Buyer seed failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
