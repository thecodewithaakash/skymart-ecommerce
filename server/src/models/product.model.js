import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Product title is required."],
      trim: true,
      minlength: [3, "Title must be at least 3 characters."],
      maxlength: [150, "Title cannot exceed 150 characters."],
    },

    description: {
      type: String,
      required: [true, "Product description is required."],
      trim: true,
      minlength: [10, "Description must be at least 10 characters."],
      maxlength: [1000, "Description cannot exceed 1000 characters."],
    },

    slug: {
      type: String,
      required: [true, "Product slug is required."],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Please provide a valid product slug.",
      ],
    },

    category: {
      type: String,
      enum: ["general", "shoes", "t-shirt", "pants", "sweater", "hoodies"],
      default: "general",
      lowercase: true,
      trim: true,
      index: true,
    },

    images: {
      type: [
        {
          url: {
            type: String,
            required: [true, "Image URL is required."],
            trim: true,
          },
          altText: {
            type: String,
            trim: true,
            default: "",
            maxlength: [200, "Alt text cannot exceed 200 characters."],
          },
          imageId:String
        },
      ],
      default: [],
      validate: {
        validator: (images) => images.length <= 5,
        message: "A product cannot have more than 5 images.",
      },
    },

    // Price stored in paise (INR)
    price: {
      type: Number,
      required: [true, "Product price is required."],
      min: [1, "Price must be greater than zero."],
      validate: {
        validator: Number.isSafeInteger,
        message: "Price must be a valid integer in paise.",
      },
    },

    stock: {
      type: Number,
      default: 0,
      min: [0, "Stock cannot be negative."],
      validate: {
        validator: Number.isSafeInteger,
        message: "Stock must be a non-negative integer.",
      },
    },

    sizes: {
      type: [
        {
          type: String,
          required: [true, "sizes are required."],
          enum: ["XS", "S", "M", "L", "XL", "XXL"],
          uppercase: true,
          trim: true,
        },
      ],
      validate: {
        validator: (sizes) => sizes.length >= 1 && sizes.length <= 6,
        message: "A product must have between 1 and 6 sizes.",
      },
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

productSchema.index(
  { title: "text", description: "text", category: "text" },
  {
    weights: { title: 10, category: 5, description: 1 },
    name: "product_knowledge_text",
  },
);

const productModel = mongoose.model("Product", productSchema);

export default productModel;
