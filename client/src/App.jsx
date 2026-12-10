import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "./contexts/AuthContext.jsx";
import { useCart } from "./contexts/CartContext.jsx";
import { AIShoppingAssistant } from "./components/AIShoppingAssistant.jsx";
import { getErrorMessage } from "./api.js";
import { AppRoutes } from "./routes/AppRoutes.jsx";

const categories = [
  ["All fashion", ""],
  ["Clothing", "t-shirt"],
  ["Shoes", "shoes"],
  ["Knitwear", "sweater"],
  ["Trousers", "pants"],
  ["Hoodies", "hoodies"],
];

function Header() {
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountNotice, setAccountNotice] = useState("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") || "";
  const { user, logout } = useAuth();
  const { itemCount } = useCart();

  const signOut = async () => {
    setAccountNotice("");
    try {
      await logout();
    } catch (error) {
      setAccountNotice(getErrorMessage(error));
    }
  };

  const search = (event) => {
    event.preventDefault();
    navigate(`/?q=${encodeURIComponent(query.trim())}`);
    setMenuOpen(false);
  };

  return (
    <>
      <div className="topline">
        <div className="shell topline-inner">
          <span>Good style. Better everyday.</span>
          <span className="topline-right">Complimentary delivery on orders over ₹1,999</span>
        </div>
      </div>
      <header className="site-header">
        <div className="shell header-main">
          <button
            className="icon-button mobile-menu-button"
            type="button"
            aria-label="Toggle navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Menu size={21} />
          </button>
          <Link className="brand" to="/" aria-label="SkyMart home">
            sky<span>mart</span>
            <i>.</i>
          </Link>
          <form className="search-bar" onSubmit={search} role="search">
            <Search size={19} aria-hidden="true" />
            <input
              aria-label="Search fashion"
              placeholder="Search clothing, shoes and more"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit">Search</button>
          </form>
          <div className="header-actions">
            <div className="account-wrap">
              {user ? (
                <button className="account-button" type="button" onClick={signOut}>
                  <UserRound size={20} />
                  <span><small>Hello, {user.name.split(" ")[0]}</small><b>Sign out</b></span>
                  <ChevronDown size={14} />
                </button>
              ) : (
                <Link className="account-button" to="/login">
                  <UserRound size={20} />
                  <span><small>Welcome</small><b>Sign in</b></span>
                  <ChevronDown size={14} />
                </Link>
              )}
            </div>
            {user?.role === "seller" ? (
              <Link className="header-link seller-shortcut" to="/seller">
                <span>Seller</span><b>Studio</b>
              </Link>
            ) : null}
            <Link className="cart-button" to="/cart" aria-label={`Shopping bag, ${itemCount} items`}>
              <ShoppingBag size={21} />
              <span>Bag</span>
              {itemCount > 0 && <b className="cart-count">{itemCount}</b>}
            </Link>
          </div>
        </div>
        <nav className={`category-nav ${menuOpen ? "category-nav-open" : ""}`}>
          <div className="shell category-nav-inner">
            {categories.map(([label, category]) => (
              <Link
                key={label}
                className={selectedCategory === category ? "active" : ""}
                to={category ? `/?category=${category}#shop` : "/#shop"}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            ))}
            {user?.role === "seller" ? (
              <Link className="seller-nav-link" to="/seller">
                Seller studio
                <ArrowRight size={14} />
              </Link>
            ) : null}
          </div>
        </nav>
      </header>
      {accountNotice && <div className="account-notice" role="status">{accountNotice}</div>}
    </>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-main">
        <div className="footer-brand">
          <Link className="brand" to="/">sky<span>mart</span><i>.</i></Link>
          <p>Everyday fashion, thoughtfully found.</p>
        </div>
        <div className="footer-links">
          <span>Discover</span>
          <Link to="/#shop">Shop fashion</Link>
          <Link to="/register">Create an account</Link>
        </div>
        <div className="footer-note">
          <span>Need a hand?</span>
          <p>We’re here to help you find your next favorite.</p>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© {new Date().getFullYear()} SkyMart</span>
        <span>Made for everyday living.</span>
      </div>
    </footer>
  );
}

function Shell() {
  return (
    <div className="app-shell">
      <Header />
      <main className="page-main">
        <AppRoutes />
      </main>
      <Footer />
      <AIShoppingAssistant />
    </div>
  );
}

export default function App() {
  return <Shell />;
}
