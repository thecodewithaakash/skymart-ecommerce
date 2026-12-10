import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Edit3, ImagePlus, Package, Store, Trash2, Upload, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { AIAnalyticsPanel } from "../components/AIAnalyticsPanel.jsx";
import { formatCategory, formatPrice } from "../components/ProductCard.jsx";

const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
const categories = [
  ["Other fashion", "general"],
  ["Clothing", "t-shirt"],
  ["Shoes", "shoes"],
  ["Trousers", "pants"],
  ["Knitwear", "sweater"],
  ["Hoodies", "hoodies"],
];

export function SellerPage() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [previews, setPreviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProductId, setDeletingProductId] = useState("");
  const formRef = useRef(null);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { category: "t-shirt", sizes: [], stock: 1 } });
  const imageFiles = watch("images");
  const productTitle = watch("title", "");
  const slugManuallyEdited = useRef(false);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError("");
    try {
      const { data } = await api.get("/seller/products");
      setProducts(data.data?.products || []);
    } catch (requestError) {
      setProductsError(getErrorMessage(requestError));
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!slugManuallyEdited.current) {
      setValue(
        "slug",
        productTitle
          .toLocaleLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
      );
    }
  }, [productTitle, setValue]);

  useEffect(() => {
    if (!imageFiles?.length) {
      setPreviews([]);
      return undefined;
    }
    const urls = Array.from(imageFiles).map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [imageFiles]);

  const submit = async (values) => {
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", values.title.trim());
      formData.append("description", values.description.trim());
      formData.append("slug", values.slug.trim().toLowerCase());
      formData.append("category", values.category);
      formData.append("price", String(Math.round(values.price * 100)));
      formData.append("stock", String(values.stock));
      values.sizes.forEach((size) => formData.append("sizes", size));
      Array.from(values.images || []).forEach((file) => formData.append("images", file));

      const { data } = editingProduct
        ? await api.put(`/product/${editingProduct._id}`, formData)
        : await api.post("/product", formData);
      setSuccess(
        editingProduct
          ? `${data.data.product.title} has been updated.`
          : `${data.data.product.title} is now in the collection.`,
      );
      setEditingProduct(null);
      slugManuallyEdited.current = false;
      reset({ category: "t-shirt", sizes: [], stock: 1 });
      await loadProducts();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);

    }
  };

  const editProduct = (product) => {
    setError("");
    setSuccess("");
    setEditingProduct(product);
    slugManuallyEdited.current = true;
    reset({
      title: product.title,
      description: product.description,
      slug: product.slug,
      category: product.category,
      price: product.price / 100,
      stock: product.stock,
      sizes: product.sizes || [],
    });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cancelEdit = () => {
    setEditingProduct(null);
    slugManuallyEdited.current = false;
    setError("");
    setSuccess("");
    reset({ category: "t-shirt", sizes: [], stock: 1 });
  };

  const startNewProduct = () => {
    cancelEdit();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.title}" from your collection?`)) return;
    setDeletingProductId(product._id);
    setProductsError("");
    try {
      await api.delete(`/product/${product._id}`);
      setProducts((current) => current.filter((item) => item._id !== product._id));
      if (editingProduct?._id === product._id) cancelEdit();
    } catch (requestError) {
      setProductsError(getErrorMessage(requestError));
    } finally {
      setDeletingProductId("");
    }
  };

  const titleField = register("title", {
    required: "A product name is required.",
    minLength: { value: 3, message: "Use at least 3 characters." },
    maxLength: { value: 150, message: "Keep the title under 150 characters." },
  });
  const slugField = register("slug", {
    required: "A product URL is required.",
    pattern: { value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: "Use lowercase letters, numbers and hyphens." },
  });

  return (
    <section className="shell seller-page">
      <div className="seller-page-heading">
        <div><span className="eyebrow">YOUR LITTLE CORNER OF SKY MART</span><h1>Seller studio</h1><p>Add a piece to the collection.</p></div>
        <div className="seller-studio-icon"><Store size={23} /></div>
      </div>
      <AIAnalyticsPanel />
      <section className="seller-products">
        <div className="seller-products-heading">
          <div>
            <span className="eyebrow">YOUR LIVE COLLECTION</span>
            <h2>Manage your pieces <span>{products.length}</span></h2>
          </div>
          <button
            className="button button-dark seller-add-button"
            type="button"
            onClick={startNewProduct}
          >
            <ImagePlus size={16} /> Add a piece
          </button>
        </div>
        {productsError && <div className="form-alert" role="alert">{productsError}</div>}
        {productsLoading ? (
          <div className="seller-list-state">Loading your collection…</div>
        ) : products.length ? (
          <div className="seller-product-list">
            {products.map((product) => (
              <article className="seller-product-row" key={product._id}>
                <div className="seller-product-image">
                  {product.images?.[0]?.url
                    ? <img src={product.images[0].url} alt={product.images[0].altText || product.title} />
                    : <Package size={18} />}
                </div>
                <div className="seller-product-info">
                  <span className="product-category">{formatCategory(product.category)}</span>
                  <b>{product.title}</b>
                  <small>{product.sizes?.length ? `Sizes ${product.sizes.join(", ")}` : "No sizes listed"}</small>
                </div>
                <div className="seller-product-stock">
                  <b>{formatPrice(product.price)}</b>
                  <small>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</small>
                </div>
                <div className="seller-product-actions">
                  <button type="button" aria-label={`Edit ${product.title}`} onClick={() => editProduct(product)}>
                    <Edit3 size={15} /> Edit
                  </button>
                  <button
                    type="button"
                    className="seller-delete-button"
                    aria-label={`Delete ${product.title}`}
                    disabled={deletingProductId === product._id}
                    onClick={() => deleteProduct(product)}
                  >
                    {deletingProductId === product._id ? <span>Deleting…</span> : <><Trash2 size={15} /> Delete</>}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="seller-list-state">
            <Package size={22} />
            <p>Your collection is ready for its first piece.</p>
          </div>
        )}
      </section>
      <div className="seller-content">
        <form className="seller-form" ref={formRef} onSubmit={handleSubmit(submit)} noValidate>
          {error && <div className="form-alert" role="alert">{error}</div>}
          {success && <div className="form-success" role="status">{success} <Link to="/#shop">See the collection <ArrowRight size={14} /></Link></div>}

          {editingProduct && (
            <div className="editing-notice">
              <span>Editing <b>{editingProduct.title}</b></span>
              <button type="button" onClick={cancelEdit}><X size={15} /> Cancel</button>
            </div>
          )}
          <div className="seller-form-section">
            <span className="form-section-number">01</span>
            <div className="seller-section-content">
              <h2>Tell us about it</h2>
              <p>A few details help shoppers find their next favorite.</p>
              <div className="field-grid">
                <label className="field field-span">
                  <span>Product name</span>
                  <input placeholder="e.g. The everyday cotton tee" {...titleField} />
                  {errors.title && <small className="field-error">{errors.title.message}</small>}
                </label>
                <label className="field">
                  <span>URL name</span>
                  <input
                    placeholder="everyday-cotton-tee"
                    {...slugField}
                    onChange={(event) => {
                      slugManuallyEdited.current = true;
                      slugField.onChange(event);
                    }}
                  />
                  {errors.slug && <small className="field-error">{errors.slug.message}</small>}
                </label>
                <label className="field">
                  <span>Category</span>
                  <select {...register("category", { required: "Choose a category." })}>
                    {categories.map(([label, value]) => <option value={value} key={value}>{label}</option>)}
                  </select>
                  {errors.category && <small className="field-error">{errors.category.message}</small>}
                </label>
                <label className="field field-span">
                  <span>Description</span>
                  <textarea rows="4" placeholder="What makes this piece feel special?" {...register("description", {
                    required: "A description is required.",
                    minLength: { value: 10, message: "Use at least 10 characters." },
                    maxLength: { value: 1000, message: "Keep the description under 1,000 characters." },
                  })} />
                  {errors.description && <small className="field-error">{errors.description.message}</small>}
                </label>
              </div>
            </div>
          </div>

          <div className="seller-form-section">
            <span className="form-section-number">02</span>
            <div className="seller-section-content">
              <h2>Price & availability</h2>
              <p>We’ll display your price in Indian rupees.</p>
              <div className="field-grid field-grid-small">
                <label className="field">
                  <span>Price (₹)</span>
                  <div className="input-prefix"><span>₹</span><input type="number" min="0.01" step="0.01" placeholder="0.00" {...register("price", {
                    required: "Enter a price.",
                    valueAsNumber: true,
                    min: { value: 0.01, message: "Price must be greater than zero." },
                    validate: (value) =>
                      (Number.isFinite(value) &&
                        Number.isSafeInteger(Math.round(value * 100)) &&
                        Math.abs(value * 100 - Math.round(value * 100)) < 1e-8) ||
                      "Enter a valid amount with up to 2 decimal places.",
                  })} /></div>
                  {errors.price && <small className="field-error">{errors.price.message}</small>}
                </label>
                <label className="field">
                  <span>Stock on hand</span>
                  <input type="number" min="0" step="1" {...register("stock", {
                    required: "Enter a stock quantity.",
                    valueAsNumber: true,
                    min: { value: 0, message: "Stock can’t be negative." },
                    validate: (value) => Number.isSafeInteger(value) || "Enter a whole number.",
                  })} />
                  {errors.stock && <small className="field-error">{errors.stock.message}</small>}
                </label>
              </div>
              <fieldset className="size-fieldset">
                <legend>Available sizes</legend>
                <div className="size-options">
                  {sizes.map((size) => <label key={size} className="size-option"><input type="checkbox" value={size} {...register("sizes", { validate: (value) => value.length > 0 || "Select at least one size." })} /><span>{size}</span></label>)}
                </div>
                {errors.sizes && <small className="field-error">{errors.sizes.message}</small>}
              </fieldset>
            </div>
          </div>

          <div className="seller-form-section">
            <span className="form-section-number">03</span>
            <div className="seller-section-content">
              <h2>Show it off</h2>
              <p>{editingProduct ? "Leave empty to keep the current images, or choose replacements." : "Add up to 5 clear product images. The first image is the cover."}</p>
              {editingProduct?.images?.length > 0 && !previews.length && (
                <div className="image-previews current-images">
                  {editingProduct.images.map((image, index) => (
                    <div className="image-preview" key={image.url}>
                      <img src={image.url} alt={image.altText || `${editingProduct.title}, image ${index + 1}`} />
                      <span>{index === 0 ? "Current cover" : "Current"}</span>
                    </div>
                  ))}
                </div>
              )}
              <label className="image-upload">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  {...register("images", {
                    validate: (files) => {
                      if (editingProduct && !files?.length) return true;
                      if (!files?.length) return "Add at least one product image.";
                      if (files.length > 5) return "You can add up to 5 images.";
                      if (Array.from(files).some((file) => !file.type.startsWith("image/"))) return "Choose image files only.";
                      return true;
                    },
                  })}
                />
                <span className="upload-icon"><ImagePlus size={20} /></span>
                <b>{editingProduct ? "Choose replacement images" : "Choose images"}</b><span>JPG, PNG or WebP · up to 5 images</span>
                <Upload size={17} className="upload-arrow" />
              </label>
              {errors.images && <small className="field-error">{errors.images.message}</small>}
              {!!previews.length && <div className="image-previews">{previews.map((url, index) => <div className="image-preview" key={url}><img src={url} alt={`Product preview ${index + 1}`} /><span>{index === 0 ? "Cover" : `${index + 1}`}</span></div>)}</div>}
            </div>
          </div>
          <div className="seller-form-actions">
            <span>{editingProduct ? "Your listing changes will be live right away." : "Your product will be added to the live collection."}</span>
            <button className="button button-dark" type="submit" disabled={submitting}>{submitting ? editingProduct ? "Saving changes…" : "Adding your piece…" : editingProduct ? "Save changes" : "Add to collection"} <ArrowRight size={17} /></button>
          </div>
        </form>
        <aside className="seller-help-card">
          <span className="seller-help-icon"><Store size={18} /></span>
          <h3>A good listing starts with the details.</h3>
          <p>Use natural light for your photos and tell shoppers what makes this piece worth reaching for.</p>
          <div className="seller-check"><span>✓</span> Clear photos</div>
          <div className="seller-check"><span>✓</span> A useful description</div>
          <div className="seller-check"><span>✓</span> Accurate stock & sizing</div>
        </aside>
      </div>
    </section>
  );
}
