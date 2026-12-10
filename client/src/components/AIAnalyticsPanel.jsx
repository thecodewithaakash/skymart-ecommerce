import { useState } from "react";
import { BarChart3, Sparkles } from "lucide-react";
import { api, getErrorMessage } from "../api.js";

function formatCurrency(paise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export function AIAnalyticsPanel() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/ai/admin/analytics");
      setReport(data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  const metrics = report?.metrics?.inventory;

  return (
    <section className="ai-analytics-panel" aria-labelledby="ai-analytics-title">
      <div className="ai-analytics-heading">
        <span className="ai-chat-icon"><BarChart3 size={18} /></span>
        <div>
          <span className="eyebrow">INVENTORY, MADE CLEARER</span>
          <h2 id="ai-analytics-title">AI store insights</h2>
        </div>
        <button
          className="button button-dark"
          type="button"
          onClick={generateReport}
          disabled={loading}
        >
          <Sparkles size={15} />
          {loading ? "Preparing insights…" : report ? "Refresh insights" : "Generate insights"}
        </button>
      </div>
      {error && <p className="ai-feature-error" role="alert">{error}</p>}
      {report && (
        <div className="ai-analytics-content">
          <div className="ai-analytics-metrics">
            <div><span>Active products</span><b>{metrics.productCount}</b></div>
            <div><span>Low stock (5 or fewer)</span><b>{metrics.lowStockCount}</b></div>
            <div><span>Out of stock</span><b>{metrics.outOfStockCount}</b></div>
            <div><span>Units in inventory</span><b>{metrics.inventoryUnits}</b></div>
            <div><span>Listed inventory value</span><b>{formatCurrency(metrics.inventoryValuePaise)}</b></div>
          </div>
          <div className="ai-analytics-insights">
            <span className="eyebrow">AI SUMMARY</span>
            <p>{report.insights}</p>
          </div>
          <p className="ai-analytics-footnote">
            Based on current active listings and stock. Sales and order data are not available yet.
          </p>
        </div>
      )}
      {!report && !error && (
        <p className="ai-analytics-prompt">
          Generate a private inventory summary with practical stock observations.
        </p>
      )}
    </section>
  );
}
