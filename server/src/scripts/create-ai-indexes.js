import mongoose from "mongoose";
import connectDB from "../config/db.config.js";
import productModel from "../models/product.model.js";

try {
  await connectDB();
  await productModel.createIndexes();
  console.log("Product indexes created.");
} catch (error) {
  console.error("Could not create product indexes:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
