import mongoose from "mongoose";
import config from "./config.js";

const connectDB = async () => {
  await mongoose.connect(config.MONGO_URI, {
    serverSelectionTimeoutMS: 10_000,
  });
};

export default connectDB;