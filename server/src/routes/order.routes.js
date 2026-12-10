import { Router } from "express";
import authenticate from "../middlewares/auth.middleware.js";
import { placeCartOrder, placeOrder, verifyPayment } from "../controllers/order.controller.js";

const router = Router();

router.post("/order/cart", authenticate, placeCartOrder);
router.post("/order/:productId", authenticate, placeOrder);
router.post("/verify-payment", authenticate, verifyPayment);

export default router;
