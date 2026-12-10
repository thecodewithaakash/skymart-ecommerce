import mongoose from "mongoose";
import productModel from "../models/product.model.js";
import productDao from "../dao/product.dao.js";
import { deleteFile, fileUpload } from "../services/imagekit.service.js";

const deleteProductImages = async (images = []) => {
  const imageIds = images.map(({ imageId }) => imageId).filter(Boolean);
  const results = await Promise.allSettled(
    imageIds.map((imageId) => deleteFile(imageId)),
  );
  const failedCount = results.filter(
    (result) => result.status === "rejected",
  ).length;

  if (failedCount > 0) {
    console.error(`Failed to delete ${failedCount} product image(s) from ImageKit.`);
  }

  return failedCount;
};

const uploadProductImages = async (files, title) => {
  const results = await Promise.allSettled(
    files.map((file) => fileUpload(file.buffer, file.originalname)),
  );
  const uploadedImages = results
    .filter((result) => result.status === "fulfilled")
    .map(({ value }) => ({
      url: value.url,
      altText: title,
      imageId: value.fileId,
    }));
  const failedUpload = results.find((result) => result.status === "rejected");

  if (failedUpload) {
    await deleteProductImages(uploadedImages);
    throw failedUpload.reason;
  }

  return uploadedImages;
};

export const addProduct = async (req, res) => {
  let uploadedImages = [];

  try {
    const {
      title,
      description,
      slug,
      category,
      price,
      stock,
      sizes,
      isActive,
    } = req.body;
    const { userId } = req.user;
    uploadedImages = await uploadProductImages(req.files ?? [], title);

    const product = await productDao.create({
      title,
      description,
      category,
      slug,
      images: uploadedImages,
      price,
      stock,
      sizes,
      isActive,
      sellerId: userId,
    });

    return res.status(201).json({
      success: true,
      message: "Product added successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    await deleteProductImages(uploadedImages);
    console.log("Error while adding product: ", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const getProducts = async (_, res) => {
  try {
    const products = await productDao.findActiveCatalog();

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: {
        products,
      },
    });
  } catch (error) {
    console.log("Error: ", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const getSellerProducts = async (req, res) => {
  try {
    const { role, userId } = req.user;

    if (role !== "seller") {
      return res.status(409).json({
        success: false,
        message: "forbidden: Access denied",
      });
    }

    const products = await productDao.findSellerCatalog(userId);

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: {
        products,
      },
    });
  } catch (error) {
    console.log("Error: ", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await productModel
      .findOne({ _id: id, isActive: true })
      .lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.log("Error: ", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const updateProductById = async (req, res) => {
  let uploadedImages = [];

  try {
    const { role, userId } = req.user;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (role !== "seller") {
      return res.status(409).json({
        success: false,
        message: "forbidden: Access denied",
      });
    }

    const ownedProduct = await productDao.findByIdForSeller(id, userId);

    if (!ownedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const { title, description, slug, category, price, stock, sizes, isActive } =
      req.body;
    const updates = { title, description, slug, category, price, stock, sizes };
    if (isActive !== undefined) updates.isActive = isActive;

    if (req.files?.length) {
      uploadedImages = await uploadProductImages(req.files, title);
      updates.images = uploadedImages;
    }

    let updatedProduct;
    try {
      updatedProduct = await productDao.updateForSeller(id, userId, updates);
    } catch (error) {
      await deleteProductImages(uploadedImages);
      throw error;
    }

    if (!updatedProduct) {
      await deleteProductImages(uploadedImages);
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const failedImageDeletes = uploadedImages.length
      ? await deleteProductImages(ownedProduct.images)
      : 0;

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      ...(failedImageDeletes > 0 && {
        warning: "Some previous product images could not be deleted.",
      }),
      data: {
        product: updatedProduct,
      },
    });
  } catch (error) {
    await deleteProductImages(uploadedImages);
    console.log("Error: ", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const deleteProductById = async (req, res) => {
  try {
    const { role, userId } = req.user;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (role !== "seller") {
      return res.status(409).json({
        success: false,
        message: "forbidden: Access denied.",
      });
    }

    const deletedProduct = await productModel.findOneAndDelete({
      _id: id,
      sellerId: userId,
    });

    if (!deletedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const failedImageDeletes = await deleteProductImages(deletedProduct.images);

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      ...(failedImageDeletes > 0 && {
        warning: "The product was deleted, but some images could not be removed.",
      }),
      data: {
        product: deletedProduct,
      },
    });
  } catch (error) {
    console.log("Error: ", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};
