import mongoose from "mongoose";

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          ref: "Product",
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
          default: 1,
          validate: {
            validator: Number.isSafeInteger,
            message: "Quantity must be a positive integer.",
          },
        },
        amount: {
          type: Number,
          required: true,
          min: 1,
          validate: {
            validator: Number.isSafeInteger,
            message: "Price must be stored in paise as a positive integer.",
          },
        },
      },
    ],
  },
  { timestamps: true },
);

cartSchema.index({ user: 1 }, { unique: true });

const cartModel = mongoose.model("Cart", cartSchema, "carts");
export default cartModel;
