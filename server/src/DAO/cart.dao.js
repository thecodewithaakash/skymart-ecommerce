import cartModel from "../models/cart.model.js";

export default {
  findByUser: (userId) => cartModel.findOne({ user: userId }),
  findWithProduct: (userId, productId) =>
    cartModel.findOne({ user: userId, "items.product": productId }),
  findPopulatedByUser: (userId) =>
    cartModel.findOne({ user: userId }).populate("items.product").lean(),
  create: (data) => cartModel.create(data),
  deleteByUser: (userId, session) =>
    cartModel.deleteOne({ user: userId }, { session }),
};
