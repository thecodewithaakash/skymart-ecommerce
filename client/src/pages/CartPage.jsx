import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCategory, formatPrice } from "../components/ProductCard.jsx";
import { useCart } from "../contexts/CartContext.jsx";
import { useAuth } from "../contexts/AuthContext.jsx";
import RazorpayPayment from "../components/Payment.jsx";

export function CartPage() {
  const { items, total, setQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();

  if (!items.length) {
    return (
      <section className="shell cart-empty">
        <div className="empty-bag-icon"><ShoppingBag size={26} /></div>
        <span className="eyebrow">YOUR BAG, YOUR PACE</span>
        <h1>Nothing in your bag.<br /><em>Yet.</em></h1>
        <p>Find something that feels like you and it’ll be waiting here.</p>
        <Link to="/#shop" className="button button-dark">Explore the collection <ArrowRight size={17} /></Link>
      </section>
    );
  }

  return (
    <section className="shell cart-page">
      <Link to="/#shop" className="back-link"><ArrowLeft size={16} /> Keep looking</Link>
      <div className="cart-heading">
        <div><span className="eyebrow">THE GOOD FINDS</span><h1>Your bag <span>({items.reduce((count, item) => count + item.quantity, 0)})</span></h1></div>
        <button className="text-button muted-button" type="button" onClick={clearCart}>Clear bag</button>
      </div>
      <div className="cart-layout">
        <div className="cart-items">
          {items.map((item) => (
            <article className="cart-item" key={item._id}>
              <Link to={`/products/${item._id}`} className="cart-item-image">
                {item.images?.[0]?.url
                  ? <img src={item.images[0].url} alt={item.images[0].altText || item.title} />
                  : <div className="product-image-placeholder"><span>SKYMART</span></div>}
              </Link>
              <div className="cart-item-details">
                <span className="product-category">{formatCategory(item.category)}</span>
                <Link to={`/products/${item._id}`} className="cart-item-title">{item.title}</Link>
                {item.selectedSize && <span className="cart-item-stock">Size: {item.selectedSize}</span>}
                <span className="cart-item-stock">{item.stock > 0 ? `${item.stock} available` : "Limited availability"}</span>
                <div className="quantity-control" aria-label={`Quantity for ${item.title}`}>
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(item._id, item.quantity - 1, item.selectedSize)}><Minus size={13} /></button>
                  <span>{item.quantity}</span>
                  <button type="button" aria-label="Increase quantity" disabled={item.stock <= 0 || item.quantity >= item.stock} onClick={() => setQuantity(item._id, item.quantity + 1, item.selectedSize)}><Plus size={13} /></button>
                </div>
              </div>
              <div className="cart-item-end">
                <strong>{formatPrice(item.price * item.quantity)}</strong>
                <button className="remove-item" type="button" onClick={() => removeItem(item._id, item.selectedSize)}><Trash2 size={15} /><span>Remove</span></button>
              </div>
            </article>
          ))}
        </div>
        <aside className="order-summary">
          <span className="eyebrow">A QUICK LOOK</span>
          <h2>Order summary</h2>
          <div className="summary-row"><span>Subtotal</span><b>{formatPrice(total)}</b></div>
          <div className="summary-row"><span>Delivery</span><span>{total >= 199900 ? "Complimentary" : "Calculated at checkout"}</span></div>
          <div className="summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
          {user ? (
            <RazorpayPayment
              cartMode
              items={items}
              className="button button-dark checkout-button"
              label="Checkout"
              onSuccess={() => clearCart()}
            />
          ) : (
            <Link className="button button-dark checkout-button" to="/login?next=%2Fcart">Sign in to checkout <ArrowRight size={17} /></Link>
          )}
          <p className="checkout-note">Secure checkout is powered by Razorpay.</p>
          <div className="summary-footnote"><ShoppingBag size={15} /><span>Your everyday finds are saved right here.</span></div>
        </aside>
      </div>
    </section>
  );
}
