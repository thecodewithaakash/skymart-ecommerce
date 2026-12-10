import { Router } from "express";
import rateLimit from "express-rate-limit";
import authenticate, { isSeller } from "../middlewares/auth.middleware.js";
import {
  answerShoppingQuestion,
  getSellerAnalytics,
  recommendProducts,
} from "../services/ai.service.js";
import {
  recommendationValidator,
  shoppingQuestionValidator,
  validateAiRequest,
} from "../validators/ai.validator.js";

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({
      success: false,
      message: "Too many AI requests. Please try again in a minute.",
    }),
});

function handleAiError(res, error) {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  console.error("AI request failed:", error.message);
  return res.status(500).json({
    success: false,
    message: "The AI request could not be completed.",
  });
}

router.post(
  "/ai/assistant",
  aiLimiter,
  shoppingQuestionValidator,
  validateAiRequest,
  async (req, res) => {
    try {
      const { question, history = [] } = req.body;
      const result = await answerShoppingQuestion(question, history.slice(-8));
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      return handleAiError(res, error);
    }
  },
);

router.post(
  "/ai/recommendations",
  aiLimiter,
  recommendationValidator,
  validateAiRequest,
  async (req, res) => {
    try {
      const result = await recommendProducts(
        req.body.preferences,
        req.body.budgetRupees === undefined
          ? undefined
          : Number(req.body.budgetRupees),
      );
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      return handleAiError(res, error);
    }
  },
);

router.post(
  "/ai/admin/analytics",
  authenticate,
  isSeller,
  aiLimiter,
  async (req, res) => {
    try {
      const result = await getSellerAnalytics(req.user.userId);
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      return handleAiError(res, error);
    }
  },
);

export default router;
