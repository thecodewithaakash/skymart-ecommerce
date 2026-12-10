import {Router} from 'express';
import authenticate from '../middlewares/auth.middleware.js'
import { addToCart, decreaseCartProductQuantity, getCartItems, removeProductFromCart } from '../controllers/cart.controller.js';

const router = Router();

router.post('/cart/:id',authenticate,addToCart)
router.get('/cart',authenticate,getCartItems)
router.post('/cart/decrease/:id',authenticate,decreaseCartProductQuantity)
router.delete('/cart/remove/:id',authenticate,removeProductFromCart)

export default router;