import { Router } from "express";
import {
  loginValidator,
  registerValidator,
} from "../validators/auth.validator.js";
import {
  login,
  logout,
  refresh,
  register,
  userInfo,
} from "../controllers/auth.controller.js";
import authenticate from "../middlewares/auth.middleware.js";
import rateLimit from "express-rate-limit";

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Try again later." },
});

// register a user
router.post("/auth/register", authLimiter, registerValidator, register);
router.post("/auth/login", authLimiter, loginValidator, login);
router.get("/auth/me", authenticate, userInfo);
router.post("/auth/logout", authenticate, logout);
router.post('/auth/refresh', authLimiter, refresh)

export default router;
