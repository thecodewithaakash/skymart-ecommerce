
import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api";
import { useAuth } from "../contexts/AuthContext.jsx";

const ORDER_ROUTES = {
    cart: "/order/cart",
    product: (productId) => `/order/${encodeURIComponent(productId)}`,
    verify: "/verify-payment",
};

const RazorpayPayment = ({
    productId,
    cartMode = false,
    items = [],
    className = "button button-dark",
    label = "Pay now",
    disabled = false,
    onSuccess,
    onError,
}) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [submitting, setSubmitting] = useState(false);

    const loadRazorpay = () => {
        if (window.Razorpay) return Promise.resolve(true);

        return new Promise((resolve) => {
            const existingScript = document.querySelector(
                'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
            );
            if (existingScript) {
                existingScript.addEventListener("load", () => resolve(true), { once: true });
                existingScript.addEventListener("error", () => resolve(false), { once: true });
                return;
            }

            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handlePayment = async () => {
        if (!cartMode && !productId) {
            onError?.("A product is required to start checkout.");
            return;
        }

        if (cartMode && items.length === 0) {
            onError?.("Your bag is empty.");
            return;
        }

        if (!user) {
            navigate(cartMode ? "/login?next=%2Fcart" : `/login?next=%2Fproducts%2F${encodeURIComponent(productId)}`);
            return;
        }

        const isLoaded = await loadRazorpay();

        if (!isLoaded) {
            onError?.("Razorpay checkout could not be loaded.");
            return;
        }

        let order;
        setSubmitting(true);
        try {
            const response = cartMode
                ? await api.post(ORDER_ROUTES.cart, {
                    items: items.map((item) => ({
                        productId: item._id,
                        quantity: item.quantity,
                    })),
                })
                : await api.post(ORDER_ROUTES.product(productId), {
                    quantity: 1,
                });
            order = response.data?.data?.order;
            if (!order?.razorpayOrderId || !order?.razorpayKeyId || !order?.amount) {
                throw new Error("The server returned incomplete order details.");
            }
        } catch (error) {
            const message = getErrorMessage(error);
            onError ? onError(message) : alert(message);
            setSubmitting(false);
            return;
        }

        const options = {
            key: order.razorpayKeyId,
            amount: order.amount,
            currency: "INR",
            name: "SkyMart",
            description: cartMode ? "SkyMart order" : "SkyMart purchase",
            order_id: order.razorpayOrderId,

            handler: async function (response) {
                try {
                    await api.post(ORDER_ROUTES.verify, {
                        orderId: response.razorpay_order_id,
                        razorpayPaymentId: response.razorpay_payment_id,
                        razorpaySignature: response.razorpay_signature,
                    });
                    onSuccess ? onSuccess(order) : alert("Payment successful.");
                } catch (error) {
                    const message = getErrorMessage(error);
                    onError ? onError(message) : alert(message);
                } finally {
                    setSubmitting(false);
                }
            },

            prefill: {
                name: user.name,
                email: user.email,
            },

            notes: {
                address: "Razorpay Corporate Office",
            },

            theme: {
                color: "#111111",
            },
        };

        const razorpay = new window.Razorpay(options);

        razorpay.on("payment.failed", function (response) {
            console.log("Payment Failed:", response.error);
            setSubmitting(false);
            alert(response.error.description);
        });

        razorpay.on("payment.success", () => setSubmitting(false));
        razorpay.on("payment.dismissed", () => setSubmitting(false));
        razorpay.open();
    };

    return (
        <button type="button" className={className} onClick={handlePayment} disabled={submitting || disabled}>
            {submitting ? "Preparing checkout…" : label}
            {!submitting && <ArrowRight size={17} />}
        </button>
    );
};

export default RazorpayPayment;
