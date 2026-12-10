import productModel from "../models/product.model.js";

export default {
  findActiveById: (id) => productModel.findOne({ _id: id, isActive: true }),
  findByIdForSeller: (id, sellerId) =>
    productModel.findOne({ _id: id, sellerId }).select("images").lean(),
  findActiveCatalog: () => productModel.find({ isActive: true }).sort({ createdAt: -1 }).lean(),
  findActiveByIds: (ids) =>
    productModel.find({ _id: { $in: ids }, isActive: true }).lean(),
  findSellerCatalog: (sellerId) =>
    productModel.find({ sellerId }).sort({ createdAt: -1 }).lean(),
  create: (data) => productModel.create(data),
  updateForSeller: (id, sellerId, update) =>
    productModel.findOneAndUpdate(
      { _id: id, sellerId },
      update,
      { new: true, runValidators: true },
    ),
  deleteForSeller: (id, sellerId) =>
    productModel.findOneAndDelete({ _id: id, sellerId }),
  reserveStock: (id, quantity, session) =>
    productModel.findOneAndUpdate(
      { _id: id, isActive: true, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true, session },
    ),
  restoreStock: (id, quantity) =>
    productModel.updateOne(
      { _id: id },
      { $inc: { stock: quantity } },
    ),
};
