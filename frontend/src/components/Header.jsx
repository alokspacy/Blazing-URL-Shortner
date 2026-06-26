import React from "react";
import { Flame, LogOut, User, Link as LinkIcon } from "lucide-react";

export default function Header({ user, onLogout, onAuthClick, onGoHome, currentView }) {
  return (
    <header style={styles.header}>
      <div style={styles.container} className="header-container">
        {/* Brand Logo & Tagline */}
        <div style={styles.logoSection} onClick={onGoHome}>
          <div style={styles.iconWrapper}>
            <Flame size={32} color="#FF6A00" style={styles.flameIcon} />
          </div>
          <div style={styles.textGroup}>
            <span className="gradient-text" style={styles.brandName}>Blazing</span>
            <span style={styles.tagline}>URL Shortner</span>
          </div>
        </div>

        {/* Navigation / Actions */}
        <nav style={styles.nav}>
          {user ? (
            <div style={styles.userSection}>
              <div style={styles.userInfo} className="d-none-mobile">
                <User size={16} color="#94A3B8" />
                <span style={styles.email} title={user.email}>{user.email}</span>
              </div>
              <button 
                onClick={onLogout} 
                style={styles.logoutBtn}
                title="Sign Out"
              >
                <LogOut size={16} />
                <span className="d-none-mobile">Sign Out</span>
              </button>
            </div>
          ) : (
            currentView !== "auth" && (
              <button onClick={onAuthClick} className="glow-btn" style={styles.authBtn}>
                <User size={16} />
                <span>Sign In / Sign Up</span>
              </button>
            )
          )}
        </nav>
      </div>
    </header>
  );
}

const styles = {
  header: {
    width: "100%",
    background: "rgba(7, 9, 14, 0.4)",
    backdropFilter: "blur(12px)",
    borderBottom: "1px solid var(--border-muted)",
    position: "sticky",
    top: 0,
    zIndex: 50,
  },
  container: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "16px 24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logoSection: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: "10px",
    cursor: "pointer",
    userSelect: "none",
  },
  textGroup: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    lineHeight: "1.1",
  },
  iconWrapper: {
    background: "rgba(255, 106, 0, 0.1)",
    padding: "6px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "1px solid rgba(255, 106, 0, 0.2)",
    boxShadow: "0 0 12px rgba(255, 106, 0, 0.2)",
  },
  flameIcon: {
    animation: "pulse 2s infinite ease-in-out",
  },
  brandName: {
    fontSize: "1.7rem",
    fontWeight: "800",
    letterSpacing: "-0.03em",
    fontFamily: "'Outfit', sans-serif",
  },
  tagline: {
    fontSize: "0.62rem",
    textTransform: "uppercase",
    letterSpacing: "0.18em",
    color: "var(--text-muted)",
    fontWeight: "700",
    marginTop: "2px",
    opacity: 0.95,
    lineHeight: "1",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },
  userSection: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "rgba(255, 255, 255, 0.04)",
    padding: "8px 12px",
    borderRadius: "8px",
    border: "1px solid var(--border-muted)",
  },
  email: {
    fontSize: "0.85rem",
    fontWeight: "500",
    color: "var(--text-main)",
    maxWidth: "160px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  logoutBtn: {
    background: "rgba(239, 68, 68, 0.1)",
    border: "1px solid rgba(239, 68, 68, 0.2)",
    color: "#fca5a5",
    padding: "8px 14px",
    borderRadius: "8px",
    fontSize: "0.85rem",
    fontWeight: "600",
    display: "flex",
    alignItems: "center",
    gap: "6px",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },
  authBtn: {
    padding: "10px 18px",
    borderRadius: "10px",
    fontSize: "0.85rem",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  }
};
