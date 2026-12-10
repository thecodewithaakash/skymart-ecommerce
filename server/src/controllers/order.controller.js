import mongoose from "mongoose";
import crypto from "crypto";
import cartDao from "../dao/cart.dao.js";
import productDao from "../dao/product.dao.js";
import orderDao from "../dao/order.dao.js";
import razorPayInstance from "../services/razorpay.service.js";
import config from "../config/config.js";
import AppError from "../utils/AppError.js";

async function createRazorpayOrder(totalAmount) {
  return razorPayInstance.orders.create({
    amount: totalAmount,
    currency: "INR",
    receipt: `sky_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`,
  });
}

async function reserveAndCreateOrder({ userId, items, totalAmount, clearCart }) {
  const razorpay = await createRazorpayOrder(totalAmount);
  const session = await mongoose.startSession();

  let order;
  try {
    try {
      await session.withTransaction(async () => {
        for (const item of items) {
          const reserved = await productDao.reserveStock(
            item.productId,
            item.quantity,
            session,
          );
          if (!reserved) {
            throw new AppError("One or more products are unavailable or out of stock.", 409);
          }
        }

        order = await orderDao.create(
          {
            userId,
            items,
            totalAmount,
            razorpayOrderId: razorpay.id,
            orderStatus: "PENDING",
            paymentStatus: "PROCESSING",
          },
          session,
        );

        if (clearCart) {
          await cartDao.deleteByUser(userId, session);
        }
      });
    } catch (error) {
      const unsupported = error?.code === 20 ||
        error?.codeName === "IllegalOperation" ||
        error?.message?.includes("retryable writes") ||
        error?.message?.includes("Transaction numbers");

      if (!unsupported) throw error;
      order = await reserveAndCreateStandalone({
        userId,
        items,
        totalAmount,
        clearCart,
        razorpay,
      });
    }
  } finally {
    await session.endSession();
  }

  return { order, razorpay };
}

async function reserveAndCreateStandalone({
  userId,
  items,
  totalAmount,
  clearCart,
  razorpay,
}) {
  const reservedItems = [];

  try {
    for (const item of items) {
      const reserved = await productDao.reserveStock(item.productId, item.quantity);
      if (!reserved) {
        throw new AppError("One or more products are unavailable or out of stock.", 409);
      }
      reservedItems.push(item);
    }

    const order = await orderDao.create({
      userId,
      items,
      totalAmount,
      razorpayOrderId: razorpay.id,
      orderStatus: "PENDING",
      paymentStatus: "PROCESSING",
    });

    if (clearCart) {
      await cartDao.deleteByUser(userId);
    }

    return order;
  } catch (error) {
    await Promise.all(
      reservedItems.map((item) =>
        productDao.restoreStock(item.productId, item.quantity),
      ),
    );
    throw error;
  }
}

export const placeOrder = async (req, res) => {
  const { productId } = req.params;
  const { userId } = req.user;

  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid Product ID", 400);
  }

  const product = await productDao.findActiveById(productId);
  if (!product || product.stock < 1) {
    throw new AppError("This product is unavailable or out of stock.", 409);
  }

  const cart = await cartDao.findWithProduct(userId, productId);
  const cartItem = cart?.items.find(
    (item) => item.product.toString() === productId,
  );
  const requestedQuantity = req.body?.quantity;
  const quantity =
    Number.isSafeInteger(requestedQuantity) && requestedQuantity >= 1
      ? requestedQuantity
      : cartItem?.quantity || 1;

  if (quantity > product.stock) {
    throw new AppError(`Only ${product.stock} item(s) are available.`, 409);
  }

  const items = [{ productId, quantity, amount: product.price }];
  const totalAmount = product.price * quantity;
  if (!Number.isSafeInteger(totalAmount)) {
    throw new AppError("The order total is too large to process.", 400);
  }

  const { order, razorpay } = await reserveAndCreateOrder({
    userId,
    items,
    totalAmount,
    clearCart: Boolean(cart),
  });

  return res.status(201).json({
    success: true,
    message: "Order placed successfully",
    data: {
      order: {
        orderId: order._id,
        razorpayOrderId: razorpay.id,
        razorpayKeyId: config.RAZORPAY_KEY_ID,
        amount: razorpay.amount,
        items,
        totalAmount,
        orderStatus: order.orderStatus,
      },
    },
  });
};

export const placeCartOrder = async (req, res) => {
  const { userId } = req.user;
  const requestedItems = req.body?.items;

  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    throw new AppError("Your bag is empty.", 400);
  }
  if (requestedItems.length > 100) {
    throw new AppError("Your bag has too many items.", 400);
  }

  const quantitiesByProduct = new Map();
  for (const item of requestedItems) {
    if (
      !mongoose.isValidObjectId(item?.productId) ||
      !Number.isSafeInteger(item?.quantity) ||
      item.quantity < 1
    ) {
      throw new AppError("Your bag contains an invalid product or quantity.", 400);
    }
    const productId = item.productId.toString();
    quantitiesByProduct.set(
      productId,
      (quantitiesByProduct.get(productId) || 0) + item.quantity,
    );
  }

  const products = await productDao.findActiveByIds([...quantitiesByProduct.keys()]);

  if (products.length !== quantitiesByProduct.size) {
    throw new AppError("One or more products in your bag are no longer available.", 409);
  }

  const items = [];
  let totalAmount = 0;
  for (const product of products) {
    const quantity = quantitiesByProduct.get(product._id.toString());
    if (quantity > product.stock) {
      throw new AppError(`${product.title} has only ${product.stock} item(s) available.`, 409);
    }
    items.push({ productId: product._id, quantity, amount: product.price });
    totalAmount += product.price * quantity;
    if (!Number.isSafeInteger(totalAmount)) {
      throw new AppError("The order total is too large to process.", 400);
    }
  }

  const { order, razorpay } = await reserveAndCreateOrder({
    userId,
    items,
    totalAmount,
    clearCart: true,
  });

  return res.status(201).json({
    success: true,
    message: "Order placed successfully",
    data: {
      order: {
        orderId: order._id,
        razorpayOrderId: razorpay.id,
        razorpayKeyId: config.RAZORPAY_KEY_ID,
        amount: razorpay.amount,
        items,
        totalAmount,
        orderStatus: order.orderStatus,
      },
    },
  });
};

export const verifyPayment = async (req, res) => {
  const { orderId, razorpayPaymentId, razorpaySignature } = req.body;
  const { userId } = req.user;

  if (!orderId || !razorpayPaymentId || !razorpaySignature) {
    throw new AppError("Missing payment verification details.", 400);
  }

  const expected = crypto
    .createHmac("sha256", config.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${razorpayPaymentId}`)
    .digest();

  let supplied;
  try {
    supplied = Buffer.from(razorpaySignature, "hex");
  } catch {
    supplied = Buffer.alloc(0);
  }

  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
    throw new AppError("Payment verification failed.", 400);
  }

  const order = await orderDao.verifyAndUpdate(
    userId,
    orderId,
    {
      razorpayPaymentId,
      paymentStatus: "SUCCESS",
      orderStatus: "CONFIRMED",
    },
  );

  if (!order) {
    throw new AppError("Order not found.", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Payment verified successfully.",
  });
};
