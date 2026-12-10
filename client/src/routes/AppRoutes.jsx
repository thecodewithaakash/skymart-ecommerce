import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";
import { AuthPage } from "../features/auth/index.js";
import { CartPage } from "../features/cart/index.js";
import { HomePage, ProductPage } from "../features/catalog/index.js";
import { SellerPage } from "../features/seller/index.js";

function ProtectedSeller() {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading">Getting your store ready…</div>;
  if (!user) return <Navigate to="/login?next=%2Fseller" replace />;
  if (user.role !== "seller") return <Navigate to="/" replace />;
  return <Outlet />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/products/:id" element={<ProductPage />} />
      <Route element={<ProtectedSeller />}>
        <Route path="/seller" element={<SellerPage />} />
      </Route>
      <Route path="*" element={<div className="shell not-found"><h1>We can’t find that page.</h1><Link className="button button-dark" to="/">Back to the shop</Link></div>} />
    </Routes>
  );
}
