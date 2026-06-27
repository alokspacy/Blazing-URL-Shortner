import React, { useState, useEffect } from "react";
import Header from "./components/Header.jsx";
import ShortenerForm from "./components/ShortenerForm.jsx";
import UrlHistory from "./components/UrlHistory.jsx";
import AnalyticsView from "./components/AnalyticsView.jsx";
import AuthCard from "./components/AuthCard.jsx";
import { Link2, Sparkles, BarChart3, ShieldCheck, Heart } from "lucide-react";

// Configured Backend Base Address
const BACKEND_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function App() {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState("dashboard"); // dashboard, auth, analytics
  const [selectedShortId, setSelectedShortId] = useState(null);
  const [urls, setUrls] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [authLoading, setAuthLoading] = useState(true);

  // Core Toast Alert Manager
  const showToast = (message, type = "info") => {
    const id = Date.now() + Math.random().toString(36).substr(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // Check auth session on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("blazing_token");
      if (!token) {
        setAuthLoading(false);
        loadGuestUrls();
        return;
      }

      try {
        const response = await fetch(`${BACKEND_URL}/api/auth/profile`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });

        const data = await response.json();
        if (response.ok && data.user) {
          setUser(data.user);
          // Load user URLs
          fetchUserUrls(token);
        } else {
          // Token expired or invalid
          localStorage.removeItem("blazing_token");
          loadGuestUrls();
        }
      } catch (err) {
        console.error("Auth check failed:", err);
        loadGuestUrls();
      } finally {
        setAuthLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Fetch authenticated user short URLs
  const fetchUserUrls = async (token) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/urls/my-urls`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok && data.urls) {
        setUrls(data.urls);
      }
    } catch (err) {
      console.error("Error fetching URLs:", err);
    }
  };

  // Load temporary guest links from sessionStorage
  const loadGuestUrls = () => {
    const guestData = sessionStorage.getItem("blazing_guest_urls");
    if (guestData) {
      try {
        setUrls(JSON.parse(guestData));
      } catch (e) {
        setUrls([]);
      }
    } else {
      setUrls([]);
    }
  };

  const handleAuthSuccess = (token, userObj) => {
    localStorage.setItem("blazing_token", token);
    setUser(userObj);
    setCurrentView("dashboard");
    fetchUserUrls(token);
    // Clear session storage urls so it doesn't merge
    sessionStorage.removeItem("blazing_guest_urls");
  };

  const handleLogout = () => {
    localStorage.removeItem("blazing_token");
    setUser(null);
    setCurrentView("dashboard");
    setSelectedShortId(null);
    setUrls([]);
    showToast("Signed out successfully", "info");
  };

  // Handle URL creation success callback
  const handleShortenSuccess = (newUrl) => {
    if (user) {
      // Reload from backend
      const token = localStorage.getItem("blazing_token");
      fetchUserUrls(token);
    } else {
      // Save locally in sessionStorage for guest views
      const updatedUrls = [newUrl, ...urls];
      setUrls(updatedUrls);
      sessionStorage.setItem("blazing_guest_urls", JSON.stringify(updatedUrls));
    }
  };

  // Handle link deletion
  const handleDeleteUrl = async (shortId) => {
    if (window.confirm("Are you sure you want to delete this short link?")) {
      try {
        const headers = {};
        const token = localStorage.getItem("blazing_token");
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(`${BACKEND_URL}/api/urls/delete/${shortId}`, {
          method: "DELETE",
          headers
        });

        if (response.ok) {
          setUrls((prev) => prev.filter((u) => u.shortId !== shortId));
          // Update sessionStorage if guest
          if (!user) {
            const filtered = urls.filter((u) => u.shortId !== shortId);
            sessionStorage.setItem("blazing_guest_urls", JSON.stringify(filtered));
          }
          showToast("Link deleted successfully", "success");
        } else {
          const data = await response.json();
          throw new Error(data.error || "Failed to delete link");
        }
      } catch (err) {
        showToast(err.message, "error");
      }
    }
  };

  const navigateToAnalytics = (shortId) => {
    if (!user) {
      showToast("Please register or sign in to view analytics", "info");
      setCurrentView("auth");
      return;
    }
    setSelectedShortId(shortId);
    setCurrentView("analytics");
  };

  if (authLoading) {
    return (
      <div style={styles.loadingScreen}>
        <div className="blazing-loader"></div>
        <span style={styles.loadingText}>Igniting Blazing URL Shortner...</span>
      </div>
    );
  }

  return (
    <div style={styles.appContainer}>
      {/* Header and Brand */}
      <Header
        user={user}
        onLogout={handleLogout}
        onAuthClick={() => setCurrentView("auth")}
        onGoHome={() => {
          setCurrentView("dashboard");
          setSelectedShortId(null);
        }}
        currentView={currentView}
      />

      {/* Main Page Content Body */}
      <main style={styles.mainContent}>
        {currentView === "auth" && (
          <AuthCard
            onAuthSuccess={handleAuthSuccess}
            onBack={() => setCurrentView("dashboard")}
            backendUrl={BACKEND_URL}
            showToast={showToast}
          />
        )}

        {currentView === "analytics" && (
          <AnalyticsView
            shortId={selectedShortId}
            onBack={() => {
              setCurrentView("dashboard");
              setSelectedShortId(null);
            }}
            backendUrl={BACKEND_URL}
            showToast={showToast}
          />
        )}

        {currentView === "dashboard" && (
          <div style={styles.dashboardContainer}>
            {/* Ambient Tagline Banners */}
            <div style={styles.heroSection} className="hero-section">
              <h1 style={styles.heroTitle} className="hero-title">
                Make Links <span className="gradient-text">Blazing Fast</span>
              </h1>
              <p style={styles.heroSubtitle} className="hero-subtitle">
                Create custom shortened URLs, manage redirects instantly, and monitor comprehensive browser and referral analytics.
              </p>
            </div>

            {/* Main Interactive Grid */}
            <div className="dashboard-grid">
              {/* Form Input Column */}
              <div style={styles.column}>
                <ShortenerForm
                  onShortenSuccess={handleShortenSuccess}
                  backendUrl={BACKEND_URL}
                  user={user}
                  showToast={showToast}
                />
              </div>

              {/* History List Column */}
              <div style={styles.column}>
                <UrlHistory
                  urls={urls}
                  onDelete={handleDeleteUrl}
                  onViewAnalytics={navigateToAnalytics}
                  backendUrl={BACKEND_URL}
                  user={user}
                  showToast={showToast}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer copyright */}
      <footer style={styles.footer}>
        <div style={styles.footerContainer}>
          <p style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
            <span>Made with</span>
            <Heart size={14} color="#FF2E93" fill="#FF2E93" style={{ animation: "pulse 1.5s infinite", display: "inline-block" }} />
            <span>by Alok</span>
          </p>
        </div>
      </footer>

      {/* Toast Notification Portal */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  appContainer: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    position: "relative",
  },
  loadingScreen: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    gap: "16px",
    background: "#07090e",
    color: "#fff",
  },
  loadingText: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "var(--text-muted)",
    letterSpacing: "0.03em",
  },
  mainContent: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  dashboardContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "36px",
    padding: "24px 0 60px 0",
  },
  heroSection: {
    textAlign: "center",
    maxWidth: "680px",
    margin: "24px auto 0 auto",
    padding: "0 24px",
  },
  heroTitle: {
    fontSize: "2.8rem",
    fontWeight: "800",
    color: "#fff",
    marginBottom: "14px",
    fontFamily: "'Outfit', sans-serif",
    letterSpacing: "-0.03em",
  },
  heroSubtitle: {
    fontSize: "1.05rem",
    color: "var(--text-muted)",
    lineHeight: "1.5",
    fontWeight: "400",
  },
  column: {
    display: "flex",
    flexDirection: "column",
  },
  footer: {
    borderTop: "1px solid var(--border-muted)",
    background: "rgba(7, 9, 14, 0.6)",
    backdropFilter: "blur(8px)",
  },
  footerContainer: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "20px 24px",
    textAlign: "center",
    fontSize: "0.78rem",
    color: "var(--text-dark)",
    fontWeight: "500",
  }
};
