import app from "./app/app.js";
import connectDB from "./config/db.config.js";
import config from "./config/config.js";
import mongoose from "mongoose";

function validateEnvironment() {
  if (!config.MONGO_URI) throw new Error("MONGO_URI is required.");
  if (!config.ACCESS_JWT_SECRET || config.ACCESS_JWT_SECRET.length < 32) {
    throw new Error("ACCESS_JWT_SECRET must be at least 32 characters.");
  }
  if (!config.REFRESH_JWT_SECRET || config.REFRESH_JWT_SECRET.length < 32) {
    throw new Error("REFRESH_JWT_SECRET must be at least 32 characters.");
  }
  if (!Number.isInteger(config.PORT) || config.PORT < 1 || config.PORT > 65535) {
    throw new Error("PORT must be a valid port number.");
  }
}

validateEnvironment();
await connectDB();

const server = app.listen(config.PORT, () => {
  console.log(`Server listening on port ${config.PORT}`);
});

async function shutdown(signal) {
  console.log(`${signal} received. Starting graceful shutdown.`);
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));