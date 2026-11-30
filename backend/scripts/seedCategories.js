
require("dotenv").config();

const mongoose = require("mongoose");
const Category = require("../models/Category");

const categories = [
  {
    name: "Fashion Wear",
    icon: "Shirt",
    items: [
      "T-Shirts", "Shirts", "Jeans", "Trousers", "Shorts",
      "Jackets", "Hoodies", "Ethnic Wear", "Formal Wear",
      "Footwear", "Accessories"
    ]
  },
  {
    name: "Bottom Wear",
    icon: "ShoppingBag",
    items: [
      "Jeans", "Cargo Pants", "Joggers", "Track Pants",
      "Shorts", "Chinos", "Linen Pants", "Formal Pants",
      "Boxers", "Pyjamas"
    ]
  },
  {
    name: "Footwear",
    icon: "Footprints",
    items: [
      "Sneakers", "Running Shoes", "Formal Shoes", "Boots",
      "Sandals", "Slippers", "Flip Flops", "Loafers",
      "Sports Shoes", "Canvas Shoes"
    ]
  },
  {
    name: "Accessories",
    icon: "Watch",
    items: [
      "Watches", "Wallets", "Belts", "Perfumes",
      "Sunglasses", "Caps", "Chains", "Bracelets",
      "Backpacks", "Gym Bags"
    ]
  },
  {
    name: "Sports Wear",
    icon: "Dumbbell",
    items: [
      "Gym T-Shirts", "Track Pants", "Compression Wear",
      "Sports Jackets", "Training Shorts", "Running Shoes",
      "Gym Accessories"
    ]
  },
  {
    name: "Formal Wear",
    icon: "Briefcase",
    items: [
      "Formal Shirts", "Formal Pants", "Blazers", "Suits",
      "Ties", "Waistcoats", "Formal Shoes", "Cufflinks"
    ]
  },
  {
    name: "Ethnic Wear",
    icon: "Crown",
    items: [
      "Kurtas", "Kurta Sets", "Sherwanis", "Nehru Jackets",
      "Ethnic Bottoms", "Mojaris"
    ]
  },
  {
    name: "New Arrivals",
    icon: "Sparkles",
    items: [
      "Latest T-Shirts", "Latest Shirts", "Trending Sneakers",
      "Latest Hoodies", "Premium Jackets"
    ]
  },
  {
    name: "Trending",
    icon: "Flame",
    items: [
      "Oversized T-Shirts", "Baggy Jeans", "Sneakers",
      "Cargo Pants", "Graphic Tees", "Co-Ord Sets"
    ]
  },
  {
    name: "Brands",
    icon: "ShoppingCart",
    items: [
      "Nike", "Adidas", "Puma", "Levis",
      "US Polo", "Allen Solly", "Roadster", "H&M"
    ]
  },
  {
    name: "Collections",
    icon: "Package",
    items: [
      "Summer Collection", "Winter Collection",
      "Party Wear", "Office Wear", "Travel Wear",
      "Premium Collection"
    ]
  }
];

// Convert a name into a URL-friendly slug
const makeSlug = (value) => {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
};

const seedCategories = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in .env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected");

    let inserted = 0;
    let updated = 0;

    for (let i = 0; i < categories.length; i++) {
      const category = categories[i];
      const parentSlug = makeSlug(category.name);

      // Create or update main category
      const parent = await Category.findOneAndUpdate(
        { slug: parentSlug },
        {
          $set: {
            name: category.name,
            icon: category.icon,
            parent: null,
            isActive: true,
            sortOrder: i + 1
          }
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true
        }
      );

      for (let j = 0; j < category.items.length; j++) {
        const itemName = category.items[j];

        // Include parent slug to avoid duplicate slug conflicts
        const childSlug =
          `${parentSlug}-${makeSlug(itemName)}`;

        await Category.findOneAndUpdate(
          { slug: childSlug },
          {
            $set: {
              name: itemName,
              parent: parent._id,
              icon: category.icon,
              isActive: true,
              sortOrder: j + 1
            }
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true
          }
        );

        inserted++;
      }

      updated++;
      console.log(`Processed: ${category.name}`);
    }

    console.log("--------------------------------");
    console.log("Category seeding completed!");
    console.log("Main categories:", updated);
    console.log("Subcategory records processed:", inserted);
    console.log("--------------------------------");

  } catch (error) {
    console.error("Category seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedCategories();
