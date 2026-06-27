import React, { useState } from "react";
import { Link, Copy, Check, BarChart3, Trash2, Calendar, MousePointerClick, ShieldAlert, Sparkles } from "lucide-react";

export default function UrlHistory({ urls, onDelete, onViewAnalytics, backendUrl, user, showToast }) {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (shortId, e) => {
    e.stopPropagation();
    const shortLink = `${backendUrl}/${shortId}`;
    navigator.clipboard.writeText(shortLink);
    setCopiedId(shortId);
    showToast("Copied to clipboard!", "success");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (dateString) => {
    try {
      const options = { month: "short", day: "numeric", year: "numeric" };
      return new Date(dateString).toLocaleDateString(undefined, options);
    } catch (e) {
      return "Recent";
    }
  };

  return (
    <div style={styles.container}>
      {/* Title & Stats Overview */}
      <div style={styles.header}>
        <div style={styles.headerTitleGroup}>
          <Link size={18} color="#FF2E93" />
          <h3 style={styles.title}>Short Link Catalog</h3>
        </div>
        {urls.length > 0 && (
          <span style={styles.countBadge}>{urls.length} links</span>
        )}
      </div>

      {/* Guest Mode Banner */}
      {!user && (
        <div style={styles.banner} className="glass-panel">
          <ShieldAlert size={18} color="var(--warning)" style={styles.bannerIcon} />
          <div style={styles.bannerContent}>
            <span style={styles.bannerTitle}>Guest View Session</span>
            <p style={styles.bannerText}>
              These links are stored temporarily. Register an account to unlock complete analytics charts and store links permanently.
            </p>
          </div>
        </div>
      )}

      {urls.length === 0 ? (
        // Empty State
        <div className="glass-panel" style={styles.emptyCard}>
          <div style={styles.emptyIconWrapper}>
            <Sparkles size={28} color="var(--text-dark)" />
          </div>
          <h4 style={styles.emptyTitle}>No short links yet</h4>
          <p style={styles.emptySubtitle}>
            Paste a long URL above to generate your first blazing fast redirect link.
          </p>
        </div>
      ) : (
        // Links List
        <div style={styles.list}>
          {urls.map((url) => {
            const shortLink = `${backendUrl}/${url.shortId}`;
            return (
              <div key={url._id || url.shortId} className="glass-panel url-item-card" style={styles.itemCard}>
                
                {/* Left section: Title & URLs */}
                <div style={styles.infoGroup}>
                  <h4 style={styles.urlTitle} title={url.title || "Untitled Link"}>
                    {url.title || "Untitled Link"}
                  </h4>
                  
                  <div style={styles.linkGroup}>
                    <a 
                      href={shortLink} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      style={styles.shortUrl}
                    >
                      {url.shortId}
                    </a>
                    <span style={styles.arrow}>→</span>
                    <span style={styles.originalUrl} title={url.originalUrl}>
                      {url.originalUrl}
                    </span>
                  </div>

                  {/* Metadata Row */}
                  <div style={styles.metaRow}>
                    <div style={styles.metaItem}>
                      <Calendar size={12} color="var(--text-dark)" />
                      <span>{formatDate(url.createdAt)}</span>
                    </div>
                    <div style={styles.metaItem}>
                      <MousePointerClick size={12} color="var(--text-dark)" />
                      <span style={styles.clickCount}>{url.clicks} clicks</span>
                    </div>
                  </div>
                </div>

                {/* Right section: Control Actions */}
                <div style={styles.actionGroup} className="url-action-group">
                  {/* Copy Button */}
                  <button 
                    onClick={(e) => handleCopy(url.shortId, e)} 
                    style={styles.actionBtn}
                    title="Copy short link"
                  >
                    {copiedId === url.shortId ? (
                      <Check size={16} color="#10B981" />
                    ) : (
                      <Copy size={16} />
                    )}
                  </button>

                  {/* Analytics Button (Require user login for detail analytics) */}
                  <button 
                    onClick={() => onViewAnalytics(url.shortId)} 
                    style={{
                      ...styles.actionBtn,
                      ...(user ? {} : styles.disabledBtn)
                    }}
                    title={user ? "View detailed statistics" : "Register to view charts"}
                    disabled={!user}
                  >
                    <BarChart3 size={16} color={user ? "var(--accent-blue)" : "var(--text-dark)"} />
                  </button>

                  {/* Delete Button */}
                  <button 
                    onClick={() => onDelete(url.shortId)} 
                    style={styles.deleteBtn}
                    title="Delete link"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    width: "100%",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
    padding: "0 4px",
  },
  headerTitleGroup: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  title: {
    fontSize: "1.1rem",
    fontWeight: "700",
    color: "var(--text-main)",
  },
  countBadge: {
    fontSize: "0.78rem",
    fontWeight: "600",
    background: "rgba(255, 46, 147, 0.1)",
    border: "1px solid rgba(255, 46, 147, 0.2)",
    color: "var(--secondary)",
    padding: "4px 8px",
    borderRadius: "12px",
  },
  banner: {
    background: "rgba(245, 158, 11, 0.05)",
    border: "1px solid rgba(245, 158, 11, 0.15)",
    padding: "12px 16px",
    borderRadius: "12px",
    display: "flex",
    gap: "12px",
    marginBottom: "20px",
  },
  bannerIcon: {
    flexShrink: 0,
    marginTop: "2px",
  },
  bannerContent: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  bannerTitle: {
    fontSize: "0.82rem",
    fontWeight: "700",
    color: "var(--warning)",
    textTransform: "uppercase",
    letterSpacing: "0.02em",
  },
  bannerText: {
    fontSize: "0.78rem",
    color: "var(--text-muted)",
    lineHeight: "1.3",
  },
  emptyCard: {
    padding: "48px 32px",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  emptyIconWrapper: {
    background: "rgba(255, 255, 255, 0.03)",
    padding: "16px",
    borderRadius: "50%",
    border: "1px solid var(--border-muted)",
    marginBottom: "16px",
  },
  emptyTitle: {
    fontSize: "1rem",
    color: "var(--text-main)",
    marginBottom: "6px",
  },
  emptySubtitle: {
    fontSize: "0.82rem",
    color: "var(--text-muted)",
    maxWidth: "280px",
    lineHeight: "1.4",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  itemCard: {
    padding: "18px 20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "24px",
  },
  infoGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    minWidth: 0, // critical for truncation
    flex: 1,
  },
  urlTitle: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "var(--text-main)",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  linkGroup: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "0.85rem",
    minWidth: 0,
  },
  shortUrl: {
    color: "var(--primary)",
    fontWeight: "700",
    textDecoration: "none",
    flexShrink: 0,
    fontFamily: "monospace",
    fontSize: "0.9rem",
    borderBottom: "1px dashed transparent",
    transition: "border 0.2s ease",
  },
  arrow: {
    color: "var(--text-dark)",
    flexShrink: 0,
  },
  originalUrl: {
    color: "var(--text-muted)",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    minWidth: 0,
    flex: 1,
  },
  metaRow: {
    display: "flex",
    gap: "16px",
    marginTop: "2px",
  },
  metaItem: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "0.78rem",
    color: "var(--text-muted)",
  },
  clickCount: {
    fontWeight: "600",
    color: "var(--accent-blue)",
  },
  actionGroup: {
    display: "flex",
    gap: "8px",
    flexShrink: 0,
  },
  actionBtn: {
    background: "rgba(255, 255, 255, 0.04)",
    border: "1px solid var(--border-muted)",
    color: "var(--text-main)",
    width: "36px",
    height: "36px",
    borderRadius: "8px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s ease",
  },
  disabledBtn: {
    opacity: 0.4,
    cursor: "not-allowed",
    background: "transparent",
  },
  deleteBtn: {
    background: "rgba(239, 68, 68, 0.06)",
    border: "1px solid rgba(239, 68, 68, 0.15)",
    color: "#fca5a5",
    width: "36px",
    height: "36px",
    borderRadius: "8px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s ease",
  }
};
