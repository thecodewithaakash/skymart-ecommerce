import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

import connectDB from "../config/db.config.js";
import userModel from "../models/user.model.js";
import productModel from "../models/product.model.js";

dotenv.config();

const USER_COUNT = 10;
const PRODUCT_COUNT = 10;
const SELLER_COUNT = 50;
const categories = ["general", "shoes", "t-shirt", "pants", "sweater", "hoodies"];
const sizes = ["XS", "S", "M", "L", "XL", "XXL"];

function buildSlug(title, index) {
  return `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${index + 1}`;
}

function getSeedUserEmails(count = USER_COUNT) {
  return Array.from({ length: count }, (_, index) => `seed.user${index + 1}@example.com`);
}

function getSeedProductSlugs() {
  return Array.from({ length: PRODUCT_COUNT }, (_, index) => {
    const category = categories[index % categories.length];
    return buildSlug(`Seed ${category} product ${index + 1}`, index);
  });
}

async function seedUsers() {
  const passwordHash = await bcrypt.hash("Password123!", 10);
  const operations = [];

  for (let index = 0; index < USER_COUNT; index += 1) {
    const role = index < SELLER_COUNT ? "seller" : "user";

    operations.push({
      updateOne: {
        filter: { email: `seed.user${index + 1}@example.com` },
        update: {
          $set: {
            name: `${role === "seller" ? "Seller" : "User"} ${index + 1}`,
            email: `seed.user${index + 1}@example.com`,
            passwordHash,
            role,
          },
        },
        upsert: true,
      },
    });
  }

  await userModel.bulkWrite(operations, { ordered: false });
  return userModel
    .find({ email: { $in: getSeedUserEmails(SELLER_COUNT) }, role: "seller" })
    .select("_id")
    .lean();
}

async function seedProducts(sellers) {
  const operations = [];

  for (let index = 0; index < PRODUCT_COUNT; index += 1) {
    const category = categories[index % categories.length];
    const title = `Seed ${category} product ${index + 1}`;
    const slug = buildSlug(title, index);
    const seller = sellers[index % sellers.length];

    operations.push({
      updateOne: {
        filter: { slug },
        update: {
          $set: {
            title,
            description: `High-quality ${category} product number ${index + 1}, generated for local development and testing.`,
            slug,
            category,
            images: [
              {
                url: `https://picsum.photos/seed/product-${index + 1}/800/800`,
                altText: title,
              },
            ],
            price: (499 + (index % 5000)) * 100,
            stock: index % 201,
            sizes: sizes.slice(0, 3 + (index % 4)),
            isActive: index % 10 !== 0,
            sellerId: seller._id,
          },
        },
        upsert: true,
      },
    });
  }

  await productModel.bulkWrite(operations, { ordered: false });
}

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The dummy data seed is disabled in production.");
  }

  const reset = process.argv.includes("--reset");

  await connectDB();

  if (reset) {
    await Promise.all([
      productModel.deleteMany({ slug: { $in: getSeedProductSlugs() } }),
      userModel.deleteMany({ email: { $in: getSeedUserEmails() } }),
    ]);
  }

  const sellers = await seedUsers();
  if (sellers.length === 0) {
    throw new Error("Could not create seed sellers.");
  }

  await seedProducts(sellers);

  console.log(`Seed complete: ${USER_COUNT} users and ${PRODUCT_COUNT} products upserted.`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seeding failed:", error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
