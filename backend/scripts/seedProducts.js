
require("dotenv").config();

const mongoose = require("mongoose");

const Product = require("../models/Product");
const Category = require("../models/Category");
const Inventory = require("../models/Inventory");

const products = [
  {
    name: "Men's Casual Shirt",
    slug: "mens-casual-shirt",
    description: "Premium cotton casual shirt for everyday comfort and style.",
    categorySlug: "fashion-wear-shirts",
    brand: "Fashion Hub",
    price: 1299,
    discountPrice: 999,
    images: [
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Black", "Blue"],
    isFeatured: true
  },
  {
    name: "Oversized Graphic T-Shirt",
    slug: "oversized-graphic-tshirt",
    description: "Trendy oversized cotton graphic T-shirt.",
    categorySlug: "fashion-wear-t-shirts",
    brand: "Fashion Hub",
    price: 899,
    discountPrice: 699,
    images: [
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "White"],
    isFeatured: true
  },
  {
    name: "Slim Fit Denim Jeans",
    slug: "slim-fit-denim-jeans",
    description: "Premium stretch denim slim fit jeans.",
    categorySlug: "bottom-wear-jeans",
    brand: "Fashion Hub",
    price: 1999,
    discountPrice: 1499,
    images: [
      "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["30", "32", "34", "36"],
    colors: ["Blue", "Black"],
    isFeatured: true
  },
  {
    name: "Men's Cargo Pants",
    slug: "mens-cargo-pants",
    description: "Comfortable multi-pocket cotton cargo pants.",
    categorySlug: "bottom-wear-cargo-pants",
    brand: "Fashion Hub",
    price: 1799,
    discountPrice: 1399,
    images: [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["30", "32", "34", "36"],
    colors: ["Olive", "Black"],
    isFeatured: true
  },
  {
    name: "Classic Chino Trousers",
    slug: "classic-chino-trousers",
    description: "Smart casual chino trousers for office and everyday wear.",
    categorySlug: "bottom-wear-chinos",
    brand: "Fashion Hub",
    price: 1599,
    discountPrice: 1199,
    images: [
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["30", "32", "34", "36"],
    colors: ["Beige", "Navy"],
    isFeatured: false
  },
  {
    name: "Premium Cotton Hoodie",
    slug: "premium-cotton-hoodie",
    description: "Soft premium cotton hoodie for winter and casual styling.",
    categorySlug: "fashion-wear-hoodies",
    brand: "Fashion Hub",
    price: 1899,
    discountPrice: 1499,
    images: [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Grey", "Black"],
    isFeatured: true
  },
  {
    name: "Men's Bomber Jacket",
    slug: "mens-bomber-jacket",
    description: "Modern lightweight bomber jacket with premium finishing.",
    categorySlug: "fashion-wear-jackets",
    brand: "Fashion Hub",
    price: 3499,
    discountPrice: 2799,
    images: [
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Black", "Brown"],
    isFeatured: true
  },
  {
    name: "Men's Running Sneakers",
    slug: "mens-running-sneakers",
    description: "Lightweight and comfortable everyday running sneakers.",
    categorySlug: "footwear-sneakers",
    brand: "Fashion Hub",
    price: 2999,
    discountPrice: 2299,
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["7", "8", "9", "10"],
    colors: ["White", "Black"],
    isFeatured: true
  },
  {
    name: "Classic Formal Shoes",
    slug: "classic-formal-shoes",
    description: "Elegant formal shoes suitable for office and special occasions.",
    categorySlug: "footwear-formal-shoes",
    brand: "Fashion Hub",
    price: 3999,
    discountPrice: 3199,
    images: [
      "https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["7", "8", "9", "10"],
    colors: ["Black", "Brown"],
    isFeatured: false
  },
  {
    name: "Premium Wrist Watch",
    slug: "premium-wrist-watch",
    description: "Stylish premium wrist watch for modern men.",
    categorySlug: "accessories-watches",
    brand: "Fashion Hub",
    price: 2499,
    discountPrice: 1999,
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["Free Size"],
    colors: ["Black", "Silver"],
    isFeatured: true
  },
  {
    name: "Leather Wallet",
    slug: "premium-leather-wallet",
    description: "Premium men's wallet with multiple card compartments.",
    categorySlug: "accessories-wallets",
    brand: "Fashion Hub",
    price: 999,
    discountPrice: 699,
    images: [
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["Free Size"],
    colors: ["Black", "Brown"],
    isFeatured: false
  },
  {
    name: "Men's Cotton Kurta",
    slug: "mens-cotton-kurta",
    description: "Traditional cotton kurta with a modern comfortable fit.",
    categorySlug: "ethnic-wear-kurtas",
    brand: "Fashion Hub",
    price: 1799,
    discountPrice: 1299,
    images: [
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["M", "L", "XL"],
    colors: ["White", "Blue"],
    isFeatured: true
  },
  {
    name: "Men's Formal Shirt",
    slug: "mens-formal-shirt",
    description: "Elegant slim fit formal shirt for office and business meetings.",
    categorySlug: "formal-wear-formal-shirts",
    brand: "Fashion Hub",
    price: 1499,
    discountPrice: 1099,
    images: [
      "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["M", "L", "XL"],
    colors: ["White", "Light Blue"],
    isFeatured: true
  },
  {
    name: "Men's Gym T-Shirt",
    slug: "mens-gym-tshirt",
    description: "Breathable quick-dry sports T-shirt for workouts.",
    categorySlug: "sports-wear-gym-t-shirts",
    brand: "Fashion Hub",
    price: 799,
    discountPrice: 599,
    images: [
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["M", "L", "XL"],
    colors: ["Black", "Grey"],
    isFeatured: false
  },
  {
    name: "Classic Leather Belt",
    slug: "classic-leather-belt",
    description: "Durable premium leather belt for formal and casual outfits.",
    categorySlug: "accessories-belts",
    brand: "Fashion Hub",
    price: 899,
    discountPrice: 649,
    images: [
      "https://images.unsplash.com/photo-1624222247344-550fb8c9c6c9?auto=format&fit=crop&w=800&q=80"
    ],
    sizes: ["32", "34", "36"],
    colors: ["Black", "Brown"],
    isFeatured: false
  }
];

async function seedProducts() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB Connected:", mongoose.connection.name);

    if (mongoose.connection.name !== "thefashionhub") {
      throw new Error("Wrong database! Expected thefashionhub");
    }

    let productCount = 0;
    let inventoryCount = 0;

    for (const item of products) {
      // Find existing category using its slug
      const category = await Category.findOne({
        slug: item.categorySlug,
        isActive: true
      });

      if (!category) {
        console.log("Category not found:", item.categorySlug);
        continue;
      }

      // Convert sizes and colors into the existing variants structure
      const variants = [];

      for (const color of item.colors) {
        for (const size of item.sizes) {
          const slugPrefix = item.slug
            .split("-")
            .map((w) => w.slice(0, 4))
            .join("")
            .slice(0, 12);
          const sku = (
            slugPrefix +
            "-" +
            color.substring(0, 3) +
            "-" +
            size
          )
            .toUpperCase()
            .replace(/[^A-Z0-9-]/g, "");

          variants.push({
            sku,
            size,
            color
          });
        }
      }

      // Insert or update product
      const product = await Product.findOneAndUpdate(
        { slug: item.slug },
        {
          $set: {
            name: item.name,
            slug: item.slug,
            description: item.description,
            category: category._id,
            brand: item.brand,
            price: item.price,
            discountPrice: item.discountPrice,
            images: item.images,
            variants,
            isFeatured: item.isFeatured,
            isActive: true
          }
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true
        }
      );

      productCount++;

      // Create/update stock for each variant
      for (const variant of variants) {
        await Inventory.findOneAndUpdate(
          {
            sku: variant.sku
          },
          {
            $set: {
              product: product._id,
              size: variant.size,
              color: variant.color
            },
            $setOnInsert: {
              sku: variant.sku,
              quantity: 20,
              reservedQuantity: 0,
              reorderLevel: 5
            }
          },
          {
            upsert: true,
            new: true,
            runValidators: true
          }
        );

        inventoryCount++;
      }

      console.log("Product completed:", product.name);
    }

    console.log("\n================================");
    console.log("PRODUCT SEEDING COMPLETED");
    console.log("Products processed:", productCount);
    console.log("Inventory variants processed:", inventoryCount);
    console.log("================================");

  } catch (error) {
    console.error("Product Seeding Error:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedProducts();
