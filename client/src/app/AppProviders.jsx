import { AuthProvider } from "../contexts/AuthContext.jsx";
import { CartProvider } from "../contexts/CartContext.jsx";

export function AppProviders({ children }) {
  return (
    <AuthProvider>
      <CartProvider>{children}</CartProvider>
    </AuthProvider>
  );
}
