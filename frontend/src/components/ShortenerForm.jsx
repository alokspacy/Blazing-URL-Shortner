import React, { useState } from "react";
import { Link2, Sparkles, Copy, Check, ArrowRight, Settings, Loader2, RefreshCw } from "lucide-react";

export default function ShortenerForm({ onShortenSuccess, backendUrl, user, showToast }) {
  const [originalUrl, setOriginalUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Results states
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!originalUrl) {
      showToast("Please enter a URL to shorten", "error");
      return;
    }

    setLoading(true);
    try {
      const headers = { "Content-Type": "application/json" };
      
      // If user is authenticated, attach JWT token
      const token = localStorage.getItem("blazing_token");
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`${backendUrl}/api/urls/shorten`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          originalUrl,
          customAlias: showOptions ? customAlias.trim() : ""
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to shorten URL");
      }

      setResult(data.url);
      setOriginalUrl("");
      setCustomAlias("");
      setCopied(false);
      showToast("URL shortened successfully!", "success");
      
      // Callback to trigger parent dashboard reload
      if (onShortenSuccess) {
        onShortenSuccess(data.url);
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const shortLink = `${backendUrl}/${result.shortId}`;
    navigator.clipboard.writeText(shortLink);
    setCopied(true);
    showToast("Copied to clipboard!", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const resetForm = () => {
    setResult(null);
    setOriginalUrl("");
    setCustomAlias("");
  };

  return (
    <div className="glass-panel form-card" style={styles.container}>
      {!result ? (
        // Shortener Form
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.header}>
            <Sparkles size={20} color="#FF6A00" />
            <h3 style={styles.title}>Shorten a Long Link</h3>
          </div>

          {/* Long URL Input */}
          <div style={styles.inputWrapper}>
            <Link2 size={20} style={styles.inputIcon} />
            <input
              type="text"
              placeholder="Paste your long link here..."
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              style={styles.input}
              className="premium-input"
              disabled={loading}
              required
            />
          </div>

          {/* Toggle Advanced Options */}
          <button
            type="button"
            onClick={() => setShowOptions(!showOptions)}
            style={styles.optionsToggle}
          >
            <Settings size={14} style={showOptions ? styles.rotatedIcon : {}} />
            <span>{showOptions ? "Hide Custom Alias" : "Add Custom Alias (Optional)"}</span>
          </button>

          {/* Collapsible Advanced Options Panel */}
          {showOptions && (
            <div style={styles.optionsPanel}>
              <label style={styles.label}>Custom Alias Backhalf</label>
              <div style={styles.aliasWrapper}>
                <span style={styles.domainPrefix}>blazing/</span>
                <input
                  type="text"
                  placeholder="e.g. promo-2026"
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  style={styles.aliasInput}
                  className="premium-input"
                  disabled={loading}
                  maxLength={30}
                />
              </div>
              {!user && (
                <p style={styles.authNotice}>
                  💡 Log in to view detailed analytics reports for this link later.
                </p>
              )}
            </div>
          )}

          {/* Action button */}
          <button
            type="submit"
            className="glow-btn"
            style={styles.submitBtn}
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={18} style={styles.spin} />
            ) : (
              <>
                <span>Shorten URL</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      ) : (
        // Result Screen
        <div style={styles.resultContainer}>
          <h3 style={styles.resultHeading}>Your link is ready!</h3>
          
          <div style={styles.resultBox}>
            <span style={styles.shortUrlText}>
              {`${backendUrl}/${result.shortId}`}
            </span>
            <button onClick={handleCopy} style={styles.copyBtn} title="Copy Link">
              {copied ? <Check size={18} color="#10B981" /> : <Copy size={18} />}
            </button>
          </div>

          <div style={styles.metaInfo}>
            <span style={styles.metaLabel}>Original URL:</span>
            <span style={styles.metaValue} title={result.originalUrl}>
              {result.originalUrl}
            </span>
          </div>

          <div style={styles.resultActions}>
            <a 
              href={`${backendUrl}/${result.shortId}`} 
              target="_blank" 
              rel="noopener noreferrer" 
              style={styles.visitLink}
            >
              Test Redirect
            </a>
            <button onClick={resetForm} style={styles.resetBtn}>
              <RefreshCw size={14} />
              <span>Shorten Another</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    width: "100%",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "4px",
  },
  title: {
    fontSize: "1.25rem",
    fontWeight: "700",
    color: "var(--text-main)",
  },
  inputWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  inputIcon: {
    position: "absolute",
    left: "14px",
    color: "var(--text-dark)",
  },
  input: {
    width: "100%",
    padding: "14px 16px 14px 44px",
    fontSize: "1rem",
  },
  optionsToggle: {
    background: "transparent",
    border: "none",
    color: "var(--text-muted)",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "0.85rem",
    fontWeight: "500",
    width: "fit-content",
    transition: "color 0.2s ease",
  },
  rotatedIcon: {
    transform: "rotate(45deg)",
    transition: "transform 0.2s ease",
  },
  optionsPanel: {
    background: "rgba(255, 255, 255, 0.02)",
    border: "1px dashed var(--border-muted)",
    padding: "16px",
    borderRadius: "10px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  label: {
    fontSize: "0.75rem",
    fontWeight: "600",
    color: "var(--text-muted)",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  aliasWrapper: {
    display: "flex",
    alignItems: "center",
  },
  domainPrefix: {
    background: "rgba(255, 255, 255, 0.04)",
    border: "1px solid var(--border-muted)",
    borderRight: "none",
    padding: "11px 14px",
    borderTopLeftRadius: "10px",
    borderBottomLeftRadius: "10px",
    fontSize: "0.95rem",
    color: "var(--text-dark)",
    fontWeight: "600",
  },
  aliasInput: {
    flex: 1,
    width: "100%",
    minWidth: 0,
    padding: "11px 14px",
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    fontSize: "0.95rem",
  },
  authNotice: {
    fontSize: "0.75rem",
    color: "var(--accent-blue)",
    lineHeight: "1.3",
  },
  submitBtn: {
    padding: "14px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    fontSize: "1rem",
  },
  spin: {
    animation: "spinner 1s linear infinite",
  },

  // Results styling
  resultContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    animation: "slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards",
  },
  resultHeading: {
    fontSize: "1.35rem",
    fontWeight: "700",
    color: "var(--success)",
    marginBottom: "20px",
  },
  resultBox: {
    width: "100%",
    background: "rgba(16, 185, 129, 0.08)",
    border: "1px solid rgba(16, 185, 129, 0.2)",
    padding: "12px 16px",
    borderRadius: "10px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginBottom: "16px",
  },
  shortUrlText: {
    fontFamily: "monospace",
    fontSize: "1.05rem",
    fontWeight: "600",
    color: "var(--text-main)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    minWidth: 0,
    flex: 1,
  },
  copyBtn: {
    background: "rgba(255, 255, 255, 0.06)",
    border: "1px solid var(--border-muted)",
    color: "var(--text-main)",
    padding: "8px",
    borderRadius: "8px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.2s ease",
  },
  metaInfo: {
    display: "flex",
    gap: "8px",
    fontSize: "0.85rem",
    width: "100%",
    justifyContent: "center",
    marginBottom: "24px",
    overflow: "hidden",
  },
  metaLabel: {
    color: "var(--text-muted)",
    flexShrink: 0,
  },
  metaValue: {
    color: "var(--text-dark)",
    textOverflow: "ellipsis",
    overflow: "hidden",
    whiteSpace: "nowrap",
  },
  resultActions: {
    display: "flex",
    gap: "14px",
    width: "100%",
  },
  visitLink: {
    flex: 1,
    background: "rgba(56, 189, 248, 0.1)",
    border: "1px solid rgba(56, 189, 248, 0.2)",
    color: "var(--accent-blue)",
    padding: "11px 16px",
    borderRadius: "8px",
    textDecoration: "none",
    fontSize: "0.9rem",
    fontWeight: "600",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  resetBtn: {
    flex: 1,
    background: "transparent",
    border: "1px solid var(--border-muted)",
    color: "var(--text-muted)",
    padding: "11px 16px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "0.9rem",
    fontWeight: "600",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "all 0.2s ease",
  }
};
