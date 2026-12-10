import { body, validationResult } from "express-validator";
import productModel from "../models/product.model.js";

export const productCategory = [
  "general",
  "shoes",
  "t-shirt",
  "pants",
  "sweater",
  "hoodies",
];

export const productSizes = ["XS", "S", "M", "L", "XL", "XXL"];

export const productValidator = [
  // TITLE
  body("title")
    .exists()
    .withMessage("Product title is required.")
    .bail()
    .isString()
    .withMessage("Product title must be a string.")
    .bail()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage("Product title must be between 3 and 150 characters."),

  // DESCRIPTION
  body("description")
    .exists()
    .withMessage("Product description is required.")
    .bail()
    .isString()
    .withMessage("Product description must be a string.")
    .bail()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage("Product description must be between 10 and 1000 characters."),

  // SLUG
  body("slug")
    .exists()
    .withMessage("Product slug is required.")
    .bail()
    .isString()
    .withMessage("Product slug must be a string.")
    .bail()
    .trim()
    .toLowerCase()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage("Please provide a valid product slug.")
    .bail()
    .custom(async (value, { req }) => {
      const filter = { slug: value };
      if (req.params.id) filter._id = { $ne: req.params.id };

      const existingSlug = await productModel
        .findOne(filter)
        .select("_id")
        .lean();

      if (existingSlug) {
        throw new Error("This slug is already in use.");
      }

      return true;
    }),

  // CATEGORY
  body("category")
    .optional()
    .isString()
    .withMessage("Product category must be a string.")
    .bail()
    .trim()
    .toLowerCase()
    .isIn(productCategory)
    .withMessage(
      `Product category must be one of: ${productCategory.join(", ")}.`,
    ),

  // IMAGES
  body("images")
    .optional()
    .isArray()
    .withMessage("Images must be an array.")
    .bail()
    .custom((images) => images.length <= 5)
    .withMessage("A product cannot have more than 5 images."),

  body("images.*").isObject().withMessage("Each image must be an object."),

  body("images.*.url")
    .exists()
    .withMessage("Image URL is required.")
    .bail()
    .isString()
    .withMessage("Image URL must be a string.")
    .bail()
    .trim()
    .isURL({
      protocols: ["http", "https"],
      require_protocol: true,
    })
    .withMessage("Please provide a valid HTTP or HTTPS image URL."),

  body("images.*.altText")
    .optional()
    .isString()
    .withMessage("Image altText must be a string.")
    .bail()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Image altText cannot exceed 200 characters."),

  // PRICE (PAISE)
  body("price")
    .exists()
    .withMessage("Product price is required.")
    .bail()
    .isInt({ min: 1, max: Number.MAX_SAFE_INTEGER })
    .withMessage("Price must be a valid positive integer in paise.")
    .bail()
    .custom((value) => Number.isSafeInteger(Number(value)))
    .withMessage("Price must be a safe integer."),

  // STOCK
  body("stock")
    .optional()
    .isInt({ min: 0, max: Number.MAX_SAFE_INTEGER })
    .withMessage("Stock must be a non-negative integer.")
    .bail()
    .custom((value) => Number.isSafeInteger(Number(value)))
    .withMessage("Stock must be a safe integer."),

  // SIZES
  body("sizes")
    .exists()
    .withMessage("Sizes are required.")
    .bail()
    .customSanitizer((sizes) => (Array.isArray(sizes) ? sizes : [sizes]))
    .isArray({ min: 1, max: 6 })
    .withMessage("Select between 1 and 6 sizes."),
  body("sizes.*")
    .exists()
    .withMessage("Product sizes are required.")
    .bail()
    .isString()
    .withMessage("Each size must be a string.")
    .bail()
    .trim()
    .toUpperCase()
    .isIn(productSizes)
    .withMessage(`Invalid size. Allowed sizes: ${productSizes.join(", ")}.`),

  // IS ACTIVE
  body("isActive")
    .optional()
    .isBoolean({ strict: true })
    .withMessage("isActive must be a boolean."),
];

// VALIDATION ERROR HANDLER
export const validateProduct = (req, res, next) => {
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
};

// ### i will understand later
// import { body, validationResult } from "express-validator";
// import productModel from "../models/product.model";

// export const productCategory = [
//   "shoes",
//   "t-shirt",
//   "pants",
//   "sweater",
//   "hoodies",
// ];

// export const productSizes = ["XS", "S", "M", "L", "XL", "XXL"];

// export const productValidator = [
//   body("title")
//     .exists()
//     .withMessage("Product title is required.")
//     .bail()
//     .isString()
//     .withMessage("Product title must be a string")
//     .bail()
//     .trim()
//     .isLength({ min: 3, max: 150 })
//     .withMessage("Product title must be between 3 to 150 characters."),
//   body("description")
//     .exists()
//     .withMessage("Product description is required.")
//     .bail()
//     .isString()
//     .withMessage("Product description must be a string")
//     .bail()
//     .trim()
//     .isLength({ min: 10, max: 1000 })
//     .withMessage("Product description must be between 10 to 1000 characters."),
//   body("slug")
//     .exists()
//     .withMessage("Product slug is required.")
//     .bail()
//     .isString()
//     .withMessage("Product slug must be a string")
//     .bail()
//     .trim()
//     .isLowercase()
//     .withMessage("Product slug must be in lowercase")
//     .bail()
//     .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
//     .withMessage("Please provide a valid product slug.")
//     .bail()
//     .custom(async (value) => {
//       const existingSlug = await productModel.findOne({ slug: value });
//       if (existingSlug) {
//         throw new Error("This slug is already in use.");
//       }
//     }),
//   body("category")
//     .exists()
//     .withMessage("Product category is required.")
//     .bail()
//     .isString()
//     .withMessage("Product category must be a string.")
//     .bail()
//     .trim()
//     .isLowercase()
//     .withMessage("Product category must be in lowercase.")
//     .bail()
//     .isIn(productCategory)
//     .withMessage(
//       `Product category must be within: ${productCategory.join(",")}`,
//     ),
//   body("images")
//     .exists()
//     .withMessage("Images are required.")
//     .bail()
//     .isArray()
//     .withMessage("images must be an array.")
//     .custom((images) => images.length <= 10)
//     .withMessage("A product cannot have more than 10 images."),
//   body("images.*.url")
//     .exists()
//     .withMessage("Image URL is required")
//     .bail()
//     .isURL()
//     .withMessage("Please provide a valid image url."),
//   body("images.*.altText")
//     .exists()
//     .withMessage("Image altText is required.")
//     .bail()
//     .isString()
//     .withMessage("Image altText must be a string.")
//     .trim(),
//   body("price")
//     .exists()
//     .withMessage("Product price is required.")
//     .bail()
//     .isNumeric()
//     .withMessage("Price must be valid number.")
//     .bail()
//     .isInt({ min: 1 })
//     .withMessage("Price must be a valid integer in paise."),
//   body("stock")
//     .optional()
//     .isNumeric()
//     .withMessage("stock must be a valid number")
//     .bail()
//     .isInt({ min: 0 })
//     .withMessage("stock must be non-negative integer."),
//   body("sizes").optional().isArray().withMessage("Sizes must be an array."),
//   body("sizes.*")
//     .trim()
//     .toUpperCase()
//     .isIn(productSizes)
//     .withMessage(`Invalid size: Allowed sizes: ${productSizes.join(",")}`),
//   body("isActive")
//     .optional()
//     .isBoolean()
//     .withMessage("isActive must be a boolean."),
// ];
