import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { api, getErrorMessage } from "../api.js";
import { ProductCard } from "./ProductCard.jsx";

export function AIRecommendations() {
  const [preferences, setPreferences] = useState("");
  const [budgetRupees, setBudgetRupees] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const getRecommendations = async (event) => {
    event.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const { data } = await api.post("/ai/recommendations", {
        preferences,
        ...(budgetRupees && { budgetRupees: Number(budgetRupees) }),
      });
      setResult(data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="shell ai-recommendations" aria-labelledby="ai-recommendations-title">
      <div className="ai-recommendations-copy">
        <span className="eyebrow"><Sparkles size={14} /> A LITTLE HELP FROM AI</span>
        <h2 id="ai-recommendations-title">Your kind of <em>find.</em></h2>
        <p>Tell us what you like. Our AI stylist will match your brief to pieces actually in the collection.</p>
        <form className="ai-recommendations-form" onSubmit={getRecommendations}>
          <label className="field">
            <span>What are you looking for?</span>
            <input
              value={preferences}
              onChange={(event) => setPreferences(event.target.value)}
              placeholder="e.g. easy layers for cool evenings"
              minLength={2}
              maxLength={500}
              required
            />
          </label>
          <label className="field">
            <span>Budget (₹, optional)</span>
            <input
              type="number"
              min="1"
              max="100000"
              step="1"
              value={budgetRupees}
              onChange={(event) => setBudgetRupees(event.target.value)}
              placeholder="Any budget"
            />
          </label>
          <button className="button button-dark" type="submit" disabled={loading}>
            {loading ? "Finding your picks…" : "Find my picks"}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>
        {error && <p className="ai-feature-error" role="alert">{error}</p>}
      </div>
      <div className="ai-recommendations-result" aria-live="polite">
        {result ? (
          <>
            <p className="ai-recommendation-explanation">{result.explanation}</p>
            {result.products.length ? (
              <div className="ai-recommendation-grid">
                {result.products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            ) : (
              <p className="ai-recommendation-empty">Try a different style or budget and I’ll look again.</p>
            )}
          </>
        ) : (
          <div className="ai-recommendations-empty">
            <Sparkles size={24} />
            <span>Your next good find, picked around you.</span>
          </div>
        )}
      </div>
    </section>
  );
}
