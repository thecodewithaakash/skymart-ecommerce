import mongoose from "mongoose";

export const ORDER_STATUS = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

const PAYMENT_STATUS = [
  "PENDING",
  "PROCESSING",
  "SUCCESS",
  "FAILED",
  "REFUNDED",
  "CANCELLED",
];

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
          validate: {
            validator: Number.isSafeInteger,
            message: "Quantity must be a positive integer.",
          },
        },
        amount: {
          type: Number,
          min: 1,
          validate: {
            validator: Number.isSafeInteger,
            message: "Price must be stored in paise as a positive integer.",
          },
        },
      },
    ],

    totalAmount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Total amount must be stored in paise as a positive integer.",
      },
    },

    orderStatus: {
      type: String,
      enum: ORDER_STATUS,
      default: "PENDING",
    },

    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUS,
      default: "PENDING",
    },

    razorpayOrderId: {
      type: String,
      default: null,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
