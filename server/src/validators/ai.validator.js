import { body, validationResult } from "express-validator";

export const shoppingQuestionValidator = [
  body("question")
    .isString()
    .withMessage("Question must be text.")
    .bail()
    .trim()
    .isLength({ min: 2, max: 1000 })
    .withMessage("Question must be between 2 and 1,000 characters."),
  body("history")
    .optional()
    .isArray({ max: 8 })
    .withMessage("Conversation history may contain up to 8 messages."),
  body("history.*.role")
    .isIn(["user", "assistant"])
    .withMessage("Conversation messages must be from the user or assistant."),
  body("history.*.content")
    .isString()
    .withMessage("Conversation message content must be text.")
    .bail()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage("Conversation messages must be between 1 and 1,000 characters."),
];

export const recommendationValidator = [
  body("preferences")
    .isString()
    .withMessage("Shopping preferences must be text.")
    .bail()
    .trim()
    .isLength({ min: 2, max: 500 })
    .withMessage("Shopping preferences must be between 2 and 500 characters."),
  body("budgetRupees")
    .optional()
    .isFloat({ min: 1, max: 100000 })
    .withMessage("Budget must be between ₹1 and ₹100,000.")
    .bail()
    .custom((value) => Number.isFinite(Number(value)))
    .withMessage("Enter a valid budget."),
];

export const validateAiRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: errors.array().map(({ path, msg }) => ({
        field: path,
        message: msg,
      })),
    });
  }
  return next();
};
