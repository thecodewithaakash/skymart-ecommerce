import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowRight, SlidersHorizontal, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { AIRecommendations } from "../components/AIRecommendations.jsx";
import { ProductCard } from "../components/ProductCard.jsx";

const categories = [
  { label: "All fashion", value: "" },
  { label: "Clothing", value: "t-shirt" },
  { label: "Shoes", value: "shoes" },
  { label: "Knitwear", value: "sweater" },
  { label: "Trousers", value: "pants" },
  { label: "Hoodies", value: "hoodies" },
];

export function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedMessage, setAddedMessage] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") || "";
  const query = searchParams.get("q") || "";
  const sort = searchParams.get("sort") || "featured";
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/products")
      .then(({ data }) => {
        if (active) setProducts(data.data?.products || []);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!addedMessage) return undefined;
    const timer = window.setTimeout(() => setAddedMessage(""), 2600);
    return () => window.clearTimeout(timer);
  }, [addedMessage]);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.toLocaleLowerCase();
    const filtered = products.filter((product) => {
      const matchesCategory = !selectedCategory || product.category === selectedCategory;
      const matchesQuery = !normalizedQuery ||
        `${product.title} ${product.description} ${product.category}`.toLocaleLowerCase().includes(normalizedQuery);
      return product.isActive !== false && matchesCategory && matchesQuery && (!inStockOnly || product.stock > 0);
    });

    if (sort === "price-low") return filtered.sort((a, b) => a.price - b.price);
    if (sort === "price-high") return filtered.sort((a, b) => b.price - a.price);
    if (sort === "newest") return filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return filtered;
  }, [products, selectedCategory, query, inStockOnly, sort]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { preventScrollReset: true });
  };

  return (
    <>
      <section className="hero">
        <div className="hero-image" role="img" aria-label="A fashion look in soft afternoon light" />
        <div className="hero-shade" />
        <div className="shell hero-content">
          <span className="eyebrow hero-eyebrow"><Sparkles size={14} /> THE EVERYDAY EDIT</span>
          <h1>Wear what<br />feels like <em>you.</em></h1>
          <p>Easy layers. Considered details. The pieces you’ll reach for again and again.</p>
          <a className="button button-light" href="#shop">Explore the collection <ArrowRight size={17} /></a>
        </div>
        <div className="hero-caption">STYLE, MADE SIMPLE <span>01 / EVERYDAY</span></div>
      </section>

      <section className="shell benefits-strip" aria-label="Shopping benefits">
        <div><span className="benefit-number">01</span><p><b>Thoughtful finds</b><small>Everyday pieces, picked with care</small></p></div>
        <div><span className="benefit-number">02</span><p><b>Easy to wear</b><small>Style that fits your real life</small></p></div>
        <div><span className="benefit-number">03</span><p><b>Made for you</b><small>Discover your new go-to</small></p></div>
      </section>

      <AIRecommendations />

      <section className="shell shop-section" id="shop">
        <div className="shop-heading">
          <div>
            <span className="eyebrow">THE SKY MART COLLECTION</span>
            <h2>{query ? `Results for “${query}”` : selectedCategory ? categories.find((category) => category.value === selectedCategory)?.label || "Shop" : "Find your everyday"}</h2>
            <p>Good pieces. No overthinking.</p>
          </div>
          <span className="result-count">{loading ? "Loading…" : `${visibleProducts.length} ${visibleProducts.length === 1 ? "piece" : "pieces"}`}</span>
        </div>

        <div className="category-pills">
          {categories.map((category) => (
            <button
              key={category.value || "all"}
              className={`category-pill transition-colors duration-200 ${selectedCategory === category.value ? "category-pill-active" : ""}`}
              type="button"
              onClick={() => updateParam("category", category.value)}
            >
              {category.label}
            </button>
          ))}
        </div>

        <div className="catalog-layout">
          <aside className="filter-sidebar">
            <div className="filter-heading"><SlidersHorizontal size={17} /><b>Refine</b></div>
            <div className="filter-group">
              <span className="filter-label">CATEGORY</span>
              {categories.slice(1).map((category) => (
                <button
                  type="button"
                  key={category.value}
                  className={`filter-category ${selectedCategory === category.value ? "filter-category-active" : ""}`}
                  onClick={() => updateParam("category", selectedCategory === category.value ? "" : category.value)}
                >
                  {category.label}<span>{selectedCategory === category.value ? "−" : "+"}</span>
                </button>
              ))}
            </div>
            <label className="stock-filter">
              <input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)} />
              <span>Available now</span>
            </label>
            <div className="filter-note">A smaller edit of the pieces you’ll actually wear.</div>
          </aside>

          <div className="catalog-content">
            <div className="catalog-toolbar">
              <span>{query ? `Showing matches for “${query}”` : "Shop all pieces"}</span>
              <label className="sort-select">
                <span>Sort by</span>
                <select value={sort} onChange={(event) => updateParam("sort", event.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
                <ArrowDown size={13} />
              </label>
            </div>

            {error ? (
              <div className="catalog-state state-error">
                <h3>We couldn’t load the collection.</h3>
                <p>{error}</p>
                <small>Check that the SkyMart API is running and try again.</small>
              </div>
            ) : loading ? (
              <div className="catalog-grid">
                {Array.from({ length: 8 }, (_, index) => <div className="product-skeleton" key={index} />)}
              </div>
            ) : visibleProducts.length ? (
              <div className="catalog-grid">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onAdded={(item) => setAddedMessage(`${item.title} added to your bag`)}
                  />
                ))}
              </div>
            ) : (
              <div className="catalog-state">
                <span className="empty-sparkle"><Sparkles size={19} /></span>
                <h3>{products.length ? "No pieces found this time." : "Your next favorite is just around the corner."}</h3>
                <p>{products.length ? "Try another search or clear a filter to see more." : "New fashion finds will appear here as soon as they’re in the collection."}</p>
                {(query || selectedCategory) && <button className="text-button" type="button" onClick={() => setSearchParams({})}>Clear filters <ArrowRight size={15} /></button>}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="editorial-band">
        <div className="shell editorial-inner">
          <div><span className="eyebrow">YOUR STYLE, YOUR PACE</span><h2>Less noise.<br /><em>More you.</em></h2></div>
          <p>Build a wardrobe around the pieces that feel right. Start with one good find.</p>
          <Link to="/#shop" className="round-arrow" aria-label="Explore the collection"><ArrowRight size={21} /></Link>
        </div>
      </section>

      {addedMessage && <div className="toast-message" role="status">{addedMessage}</div>}
    </>
  );
}
