import { body, validationResult } from "express-validator";

export const registerValidator = [
  body("name")
    .exists()
    .withMessage("Name is Required.")
    .bail()
    .isString()
    .withMessage("Name must be a string.")
    .bail()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("Name must be  between  3 to 100 characters."),
  body("email")
    .exists()
    .withMessage("Email is required.")
    .bail()
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email.")
    .normalizeEmail(),
  body("password")
    .exists()
    .withMessage("Password is required.")
    .bail()
    .isString()
    .withMessage("Password must be a string.")
    .bail()
    .trim()
    .isLength({ min: 8, max: 64 })
    .withMessage("Password must be between 8 and 64 characters."),
  (req, res, next) => {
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

    next();
  },
];

export const loginValidator = [
  body("email")
    .exists()
    .withMessage("Email is required.")
    .bail()
    .trim()
    .isEmail()
    .withMessage("Please enter a valid email address.")
    .normalizeEmail(),
  body("password")
    .exists()
    .withMessage("Password is required.")
    .bail()
    .isString()
    .withMessage("Password must be a string.")
    .bail()
    .trim()
    .isLength({ min: 8, max: 64 })
    .withMessage("Password must be between 8 to 64 characters."),

  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation Failed",
        errors: errors.array().map(({ path, msg }) => ({
          field: path,
          message: msg,
        })),
      });
    }
    next();
  },
];
