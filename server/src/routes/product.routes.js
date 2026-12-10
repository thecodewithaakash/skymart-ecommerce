import {Router} from 'express';
import authenticate, { isSeller } from '../middlewares/auth.middleware.js';
import {
    addProduct,
    deleteProductById,
    getSellerProducts,
    getProductById,
    getProducts,
    updateProductById,
} from '../controllers/product.controller.js';
import { productValidator, validateProduct } from '../validators/product.validator.js';
import { productUpload } from "../middlewares/upload.middleware.js";

const router = Router();
router.get('/products', getProducts);
router.get(['/products/seller', '/seller/products'], authenticate, isSeller, getSellerProducts);
router.get('/products/:id', getProductById);
router.post(['/product', '/products'],authenticate,isSeller,productUpload.array('images',5),productValidator,validateProduct,addProduct);
router.put(['/product/:id', '/products/:id'],authenticate,isSeller,productUpload.array('images',5),productValidator,validateProduct,updateProductById);
router.delete(['/product/:id', '/products/:id'],authenticate,isSeller,deleteProductById);

export default router;