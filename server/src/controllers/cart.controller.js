import cartModel from "../models/cart.model.js";
import productModel from "../models/product.model.js";
import mongoose from "mongoose";

/**
 * @desc Add product to cart or increase quantity
 * @route POST /api/cart/:id
 * @access Private
 */

export const addToCart = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    // 1. Validate authenticated user
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "unauthorized.",
      });
    }

    // 2. Validate product ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    // 3. Check whether product exists
    const product = await productModel.findOne({
      _id: id,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or is no longer available!",
      });
    }

    if (product.stock < 1) {
      return res.status(409).json({
        success: false,
        message: "This product is currently out of stock.",
      });
    }

    // Check if user's cart exists
    const cart = await cartModel.findOne({ user: userId });
    // console.log("Cart-->", cart);

    if (cart) {
      // Check if product already exists in cart
      const productExists = cart.items.some(
        (item) => item.product.toString() === id,
      );

      if (productExists) {
        const existingItem = cart.items.find(
          (item) => item.product.toString() === id,
        );
        if (existingItem.quantity >= product.stock) {
          return res.status(409).json({
            success: false,
            message: `Only ${product.stock} item(s) are available.`,
          });
        }
      }

      // console.log("productExists -->",productExists);

      const updatedCart = await cartModel.findOneAndUpdate(
        { user: userId },
        productExists
          ? { $inc: { "items.$[item].quantity": 1 } }
          : { $push: { items: { product: id, quantity: 1, amount: product.price } } },
        {
          returnDocument: "after",
          runValidators: true,
          ...(productExists && {
            arrayFilters: [{ "item.product": id }],
          }),
        },
      );

      return res.status(200).json({
        success: true,
        message: productExists
          ? "Cart quantity updated successfully"
          : "Product added to cart successfully",
        cart: updatedCart,
      });
    }

    // if cart does not exist's - Create new cart
    const newCart = await cartModel.create({
      user: userId,
      items: [{ product: id, quantity: 1, amount: product.price }],
    });

    return res.status(201).json({
      success: true,
      message: "Product added to cart successfully",
      cart: newCart,
    });
  } catch (error) {
    console.error("Add to cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getCartItems = async (req, res) => {
  try {
    const { userId } = req.user;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    //  We use .lean() to boost query performance and cut down on memory usage by returning Plain Old JavaScript Objects (POJOs) instead of heavy Mongoose Document instances.
    const cart = await cartModel
      .findOne({ user: userId })
      .populate("items.product")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      data: {
        cart: cart || [],
      },
    });
  } catch (error) {
    console.error("getCartItems error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const decreaseCartProductQuantity = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "ProductId is not valid",
      });
    }

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const cart = await cartModel.findOne({
      user: userId,
      "items.product": id,
    });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart or product not found!",
      });
    }

    const item = cart.items.find((item) => item.product.toString() === id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Product not found in cart!",
      });
    }

    // Remove product if quantity is 1
    if (item.quantity <= 1) {
      const updatedCart = await cartModel.findOneAndUpdate(
        { user: userId },
        { $pull: { items: { product: id } } },
        {
          returnDocument: "after",
          runValidators: true,
        },
      );

      return res.status(200).json({
        success: true,
        message: "Product removed from cart successfully.",
        data: {
          cart: updatedCart,
        },
      });
    }

    // Decrease quantity by 1
    const updatedCart = await cartModel.findOneAndUpdate(
      { user: userId, "items.product": id },
      { $inc: { "items.$.quantity": -1 } },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    return res.status(200).json({
      success: true,
      message: "Product quantity decreased successfully.",
      data: {
        cart: updatedCart,
      },
    });
  } catch (error) {
    console.error("Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const removeProductFromCart = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "ProductId is not valid",
      });
    }

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const cart = await cartModel.findOne({ user: userId });

    if (!cart) {
      return res.status(200).json({
        success: true,
        message: "Cart is already empty.",
        data: { cart: null },
      });
    }

    const isProductExist = cart.items.some(
      (item) => item.product.toString() === id
    );

    if (!isProductExist) {
      return res.status(200).json({
        success: true,
        message: "Product is already removed from the cart.",
        data: { cart },
      });
    }

    const removedFromCart = await cartModel.findOneAndUpdate(
      { user: userId },
      { $pull: { items: { product: id } } },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Product removed from cart successfully.",
      data: {
        cart: removedFromCart,
      },
    });
  } catch (error) {
    console.error("Remove from cart error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};