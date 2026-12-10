import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../api.js";
import { formatPrice } from "./ProductCard.jsx";

const suggestions = [
  "Help me find a comfortable everyday outfit",
  "What can I get under ₹1,000?",
];

export function AIShoppingAssistant() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, sending, open]);

  const ask = async (event) => {
    event.preventDefault();
    const text = question.trim();
    if (!text || sending) return;

    const previousMessages = messages;
    setQuestion("");
    setError("");
    setMessages((current) => [...current, { role: "user", content: text }]);
    setSending(true);

    try {
      const { data } = await api.post("/ai/assistant", {
        question: text,
        history: previousMessages
          .slice(-8)
          .map(({ role, content }) => ({ role, content })),
      });
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.data.answer,
          sources: data.data.sources,
        },
      ]);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setMessages((current) => current.slice(0, -1));
      setQuestion(text);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="ai-assistant">
      {open && (
        <section
          className="ai-chat-panel"
          aria-label="AI shopping assistant"
          aria-live="polite"
        >
          <header className="ai-chat-heading">
            <span className="ai-chat-icon"><Sparkles size={17} /></span>
            <div>
              <b>Your SkyMart stylist</b>
              <small>Product answers grounded in our collection</small>
            </div>
            <button
              className="icon-button"
              type="button"
              aria-label="Close shopping assistant"
              onClick={() => setOpen(false)}
            >
              <X size={18} />
            </button>
          </header>
          <div className="ai-chat-messages">
            {!messages.length && (
              <div className="ai-chat-welcome">
                <Bot size={20} />
                <p>Tell me what you’re looking for and I’ll find a few good matches.</p>
                <div>
                  {suggestions.map((suggestion) => (
                    <button
                      type="button"
                      key={suggestion}
                      onClick={() => setQuestion(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message, index) => (
              <article
                className={`ai-chat-message ai-chat-${message.role}`}
                key={`${message.role}-${index}`}
              >
                <p>{message.content}</p>
                {message.sources?.length > 0 && (
                  <div className="ai-chat-sources">
                    {message.sources.map((product) => (
                      <Link
                        key={product._id}
                        to={`/products/${product._id}`}
                        onClick={() => setOpen(false)}
                      >
                        <span>{product.title}</span>
                        <b>{formatPrice(product.price)}</b>
                      </Link>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {sending && <p className="ai-chat-status">Finding a thoughtful answer…</p>}
            {error && <p className="ai-chat-error" role="alert">{error}</p>}
            <div ref={endRef} />
          </div>
          <form className="ai-chat-form" onSubmit={ask}>
            <input
              aria-label="Ask the shopping assistant"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about styles, sizes or products…"
              maxLength={1000}
            />
            <button
              type="submit"
              aria-label="Send question"
              disabled={!question.trim() || sending}
            >
              <Send size={17} />
            </button>
          </form>
        </section>
      )}
      <button
        className="ai-assistant-toggle"
        type="button"
        aria-label={open ? "Close shopping assistant" : "Open AI shopping assistant"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={22} /> : <Sparkles size={22} />}
        {!open && <span>Ask SkyMart AI</span>}
      </button>
    </div>
  );
}
