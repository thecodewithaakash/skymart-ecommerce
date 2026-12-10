import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "./AuthContext.jsx";

const CartContext = createContext(null);
const CART_KEY = "skymart_cart";

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);
  const { user } = useAuth();

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (!user) return;

    let active = true;
    api.get("/cart")
      .then(({ data }) => {
        if (!active) return;
        const serverCart = data.data?.cart?.items || [];
        setItems(serverCart
          .filter((item) => item.product)
          .map((item) => ({
            ...item.product,
            quantity: item.quantity,
          })));
      })
      .catch(() => {});

    return () => { active = false; };
  }, [user]);

  const addItem = async (product, selectedSize = "") => {
    setItems((current) => {
      const found = current.find(
        (item) => item._id === product._id && item.selectedSize === selectedSize,
      );
      return found
        ? current.map((item) =>
            item._id === product._id && item.selectedSize === selectedSize
              ? { ...item, quantity: Math.min(item.quantity + 1, product.stock || 1) }
              : item,
          )
        : [...current, { ...product, selectedSize, quantity: 1 }];
    });

    if (user) {
      await api.post(`/cart/${product._id}`);
    }
  };

  const setQuantity = async (id, quantity, selectedSize = "") => {
    const currentItem = items.find(
      (item) => item._id === id && item.selectedSize === selectedSize,
    );
    if (quantity < 1) {
      setItems((current) =>
        current.filter(
          (item) => item._id !== id || item.selectedSize !== selectedSize,
        ),
      );
      if (user) {
        try {
          await api.delete(`/cart/remove/${id}`);
        } catch (error) {
          if (error?.response?.status !== 404) throw error;
        }
      }
      return;
    }
    setItems((current) =>
      current.map((item) =>
        item._id === id && item.selectedSize === selectedSize
          ? { ...item, quantity: Math.min(quantity, item.stock || 1) }
          : item,
      ),
    );

    if (!user || !currentItem) return;
    const difference = quantity - currentItem.quantity;
    if (difference > 0) {
      for (let index = 0; index < difference; index += 1) {
        await api.post(`/cart/${id}`);
      }
    } else {
      for (let index = 0; index < Math.abs(difference); index += 1) {
        await api.post(`/cart/decrease/${id}`);
      }
    }
  };

  const removeItem = async (id, selectedSize = "") => {
    setItems((current) =>
      current.filter(
        (item) => item._id !== id || item.selectedSize !== selectedSize,
      ),
    );
    if (user) {
      try {
        await api.delete(`/cart/remove/${id}`);
      } catch (error) {
        if (error?.response?.status !== 404) throw error;
      }
    }
  };

  const clearCart = async () => {
    if (user) {
      await Promise.allSettled(
        items.map((item) => api.delete(`/cart/remove/${item._id}`)),
      );
    }
    setItems([]);
  };
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const value = useMemo(
    () => ({ items, itemCount, total, addItem, setQuantity, removeItem, clearCart }),
    [items, itemCount, total],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
