import { ArrowUpRight, ShoppingBag } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../contexts/CartContext.jsx";

export function formatPrice(paise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format((Number(paise) || 0) / 100);
}

export function formatCategory(category) {
  const labels = {
    general: "Fashion",
    shoes: "Shoes",
    "t-shirt": "Clothing",
    pants: "Trousers",
    sweater: "Knitwear",
    hoodies: "Hoodies",
  };
  return labels[category] || "Fashion";
}

export function ProductCard({ product, onAdded }) {
  const { addItem } = useCart();
  const navigate = useNavigate();
  const image = product.images?.[0];
  const unavailable = product.stock === 0;

  return (
    <article className="product-card">
      <Link className="product-image-wrap" to={`/products/${product._id}`}>
        {image?.url ? (
          <img className="product-image" src={image.url} alt={image.altText || product.title} loading="lazy" />
        ) : (
          <div className="product-image-placeholder"><span>SKYMART</span></div>
        )}
        {unavailable && <span className="product-badge">Sold out</span>}
        <span className="product-quick-view"><ArrowUpRight size={17} /> View item</span>
      </Link>
      <div className="product-card-info">
        <div className="product-card-copy">
          <span className="product-category">{formatCategory(product.category)}</span>
          <Link to={`/products/${product._id}`} className="product-title">{product.title}</Link>
          <strong className="product-price">{formatPrice(product.price)}</strong>
        </div>
        <button
          className="quick-add"
          type="button"
          aria-label={product.sizes?.length ? `Choose a size for ${product.title}` : `Add ${product.title} to bag`}
          disabled={unavailable}
          onClick={() => {
            if (product.sizes?.length) {
              navigate(`/products/${product._id}`);
              return;
            }
            addItem(product);
            onAdded?.(product);
          }}
        >
          <ShoppingBag size={17} />
        </button>
      </div>
    </article>
  );
}
