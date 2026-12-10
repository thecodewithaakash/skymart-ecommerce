import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import authRoutes from '../routes/auth.routes.js';
import productRoutes from '../routes/product.routes.js'
import cartRoutes from '../routes/cart.routes.js';
import aiRoutes from '../routes/ai.routes.js';
import orderRoutes from '../routes/order.routes.js'
import config from "../config/config.js";
import { notFoundHandler, errorHandler } from "../middlewares/error.middleware.js";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin: config.CORS_ORIGIN === "*" ? "*" : config.CORS_ORIGIN.split(",").map((value) => value.trim()),
  credentials: config.CORS_ORIGIN !== "*",
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
if (config.NODE_ENV !== "test") app.use(morgan(config.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/health-status", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  return res.status(ready ? 200 : 503).json({
    success: ready,
    status: ready ? "ready" : "degraded",
  });
});

app.use('/api',authRoutes);
app.use('/api',productRoutes)
app.use('/api',cartRoutes)
app.use('/api',aiRoutes)
app.use('/api',orderRoutes)

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
