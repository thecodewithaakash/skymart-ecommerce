import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ShoppingBag } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { formatCategory, formatPrice } from "../components/ProductCard.jsx";
import { useCart } from "../contexts/CartContext.jsx";
import RazorpayPayment from "../components/Payment.jsx";

export function ProductPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get(`/products/${id}`)
      .then(({ data }) => {
        if (active && data.data?.product) {
          setProduct(data.data.product);
          setSelectedSize("");
          setSelectedImage(0);
          setAdded(false);
        }
        else if (active) setError("This piece is no longer available.");
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="page-loading">Finding your piece…</div>;
  if (error || !product) {
    return <section className="shell product-error"><span className="eyebrow">A LITTLE DETOUR</span><h1>{error || "Piece not found."}</h1><Link to="/#shop" className="button button-dark"><ArrowLeft size={16} /> Back to the collection</Link></section>;
  }

  const images = product.images?.filter((item) => item.url) || [];
  const image = images[selectedImage] || images[0];
  return (
    <section className="shell product-detail">
      <Link to="/#shop" className="back-link"><ArrowLeft size={16} /> Back to the collection</Link>
      <div className="product-detail-layout">
        <div className="detail-gallery">
          <div className="detail-image">
          {image?.url ? <img src={image.url} alt={image.altText || product.title} /> : <div className="product-image-placeholder"><span>SKYMART</span></div>}
          </div>
          {images.length > 1 && <div className="detail-thumbnails" aria-label="Product images">
            {images.map((item, index) => (
              <button
                type="button"
                key={item.url}
                className={index === selectedImage ? "detail-thumbnail detail-thumbnail-active" : "detail-thumbnail"}
                onClick={() => setSelectedImage(index)}
                aria-label={`View product image ${index + 1}`}
                aria-pressed={index === selectedImage}
              >
                <img src={item.url} alt={item.altText || `${product.title}, image ${index + 1}`} />
              </button>
            ))}
          </div>}
        </div>
        <div className="detail-copy">
          <span className="eyebrow">{formatCategory(product.category)}</span>
          <h1>{product.title}</h1>
          <strong className="detail-price">{formatPrice(product.price)}</strong>
          <div className="detail-rule" />
          <p className="detail-description">{product.description}</p>
          {product.sizes?.length > 0 && (
            <div className="detail-sizes">
              <span className="filter-label">CHOOSE YOUR SIZE</span>
              <div>{product.sizes.map((size) => (
                <button
                  type="button"
                  key={size}
                  className={selectedSize === size ? "size-choice size-choice-active" : "size-choice"}
                  onClick={() => { setSelectedSize(size); setAdded(false); }}
                  aria-pressed={selectedSize === size}
                >
                  {size}
                </button>
              ))}</div>
            </div>
          )}
          <p className={`availability ${product.stock > 0 ? "available" : "unavailable"}`}>
            <span />{product.stock > 0 ? `${product.stock} available` : "Currently unavailable"}
          </p>
          <button
            type="button"
            className="button button-dark detail-add"
            disabled={!product.stock || !product.isActive || (product.sizes?.length > 0 && !selectedSize)}
            onClick={() => { addItem(product, selectedSize); setAdded(true); }}
          >
            {added ? <><Check size={17} /> Added to your bag</> : <><ShoppingBag size={17} /> {product.sizes?.length > 0 && !selectedSize ? "Choose a size" : "Add to bag"} <ArrowRight size={16} /></>}
          </button>
          <RazorpayPayment
            productId={id}
            className="button button-light detail-buy-now"
            label="Buy now"
            disabled={!product.stock || !product.isActive || (product.sizes?.length > 0 && !selectedSize)}
          />
          <p className="detail-delivery">Complimentary delivery on orders over ₹1,999.</p>
        </div>
      </div>
    </section>
  );
}
