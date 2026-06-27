import React, { useEffect, useState } from "react";
import { ArrowLeft, BarChart3, Globe, Laptop, Chrome, Calendar, ShieldCheck, HelpCircle, Loader2 } from "lucide-react";

export default function AnalyticsView({ shortId, onBack, backendUrl, showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const headers = {};
        const token = localStorage.getItem("blazing_token");
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(`${backendUrl}/api/urls/analytics/${shortId}`, {
          method: "GET",
          headers
        });

        const resData = await response.json();
        if (!response.ok) {
          throw new Error(resData.error || "Failed to fetch analytics");
        }

        setData(resData);
      } catch (err) {
        showToast(err.message, "error");
        onBack(); // go back on failure
      } finally {
        setLoading(false);
      }
    };

    if (shortId) {
      fetchAnalytics();
    }
  }, [shortId, backendUrl]);

  if (loading) {
    return (
      <div style={styles.loadingWrapper}>
        <Loader2 size={36} color="var(--primary)" style={styles.spin} />
        <p style={styles.loadingText}>Assembling link statistics...</p>
      </div>
    );
  }

  if (!data) return null;

  // Destructure statistics
  const { title, originalUrl, createdAt, totalClicks, uniqueClicks, breakdowns } = data;
  const { referrers, browsers, operatingSystems, devices, timeline } = breakdowns;

  // Helper to calculate percentages
  const getPercentage = (count) => {
    if (totalClicks === 0) return 0;
    return Math.round((count / totalClicks) * 100);
  };

  // Convert breakdown objects to sorted arrays
  const sortedReferrers = Object.entries(referrers || {}).sort((a, b) => b[1] - a[1]);
  const sortedBrowsers = Object.entries(browsers || {}).sort((a, b) => b[1] - a[1]);
  const sortedOS = Object.entries(operatingSystems || {}).sort((a, b) => b[1] - a[1]);

  // Prepare timeline coordinates for SVG chart
  const timelineEntries = Object.entries(timeline || {}).sort((a, b) => new Date(a[0]) - new Date(b[0]));
  const maxClicksInDay = timelineEntries.length > 0 ? Math.max(...timelineEntries.map(e => e[1])) : 0;

  return (
    <div style={styles.container}>
      {/* Back Button */}
      <button onClick={onBack} style={styles.backBtn}>
        <ArrowLeft size={16} />
        <span>Back to Dashboard</span>
      </button>

      {/* Link Info Card */}
      <div className="glass-panel analytics-card" style={styles.infoCard}>
        <div style={styles.infoHead}>
          <div style={styles.titleGroup}>
            <BarChart3 size={24} color="var(--primary)" />
            <h2 style={styles.linkTitle} title={title}>{title || "Untitled Link"}</h2>
          </div>
          <span style={styles.dateLabel}>Created {new Date(createdAt).toLocaleDateString()}</span>
        </div>
        <div style={styles.urlRow} className="analytics-url-row">
          <span style={styles.urlSub}>Short link:</span>
          <a href={`${backendUrl}/${shortId}`} target="_blank" rel="noopener noreferrer" style={styles.shortUrl}>
            {`${backendUrl}/${shortId}`}
          </a>
        </div>
        <div style={styles.urlRow} className="analytics-url-row">
          <span style={styles.urlSub}>Original URL:</span>
          <span style={styles.originalUrl} title={originalUrl}>{originalUrl}</span>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div style={styles.metricsGrid}>
        <div className="glass-panel" style={styles.metricCard}>
          <span style={styles.metricLabel}>Total Clicks</span>
          <div style={styles.metricValGroup}>
            <span style={styles.metricValue}>{totalClicks}</span>
            <div style={styles.metricIconBox}><Globe size={20} color="var(--primary)" /></div>
          </div>
        </div>
        <div className="glass-panel" style={styles.metricCard}>
          <span style={styles.metricLabel}>Unique Visitors</span>
          <div style={styles.metricValGroup}>
            <span style={styles.metricValue}>{uniqueClicks}</span>
            <div style={styles.metricIconBox}><ShieldCheck size={20} color="var(--accent-blue)" /></div>
          </div>
        </div>
      </div>

      {/* Timeline Chart */}
      <div className="glass-panel analytics-card" style={styles.chartPanel}>
        <h3 style={styles.chartTitle}>Click Activity Timeline</h3>
        {timelineEntries.length === 0 ? (
          <div style={styles.emptyChart}>No redirect clicks recorded yet. Click statistics will populate in real time.</div>
        ) : (
          <div style={styles.chartContainer}>
            {/* SVG Custom Line Chart */}
            <svg viewBox="0 0 500 120" style={styles.svg}>
              {/* Grid Lines */}
              <line x1="0" y1="20" x2="500" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="0" y1="60" x2="500" y2="60" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              <line x1="0" y1="100" x2="500" y2="100" stroke="rgba(255,255,255,0.05)" strokeWidth="1.5" />

              {/* Area path */}
              <path
                d={`M 0 100 ${timelineEntries.map((entry, idx) => {
                  const x = (idx / (timelineEntries.length - 1 || 1)) * 500;
                  const y = 100 - (entry[1] / (maxClicksInDay || 1)) * 80;
                  return `L ${x} ${y}`;
                }).join(" ")} L 500 100 Z`}
                fill="url(#gradient-glow)"
                opacity="0.15"
              />

              {/* Line path */}
              <path
                d={timelineEntries.map((entry, idx) => {
                  const x = (idx / (timelineEntries.length - 1 || 1)) * 500;
                  const y = 100 - (entry[1] / (maxClicksInDay || 1)) * 80;
                  return `${idx === 0 ? "M" : "L"} ${x} ${y}`;
                }).join(" ")}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Dots */}
              {timelineEntries.map((entry, idx) => {
                const x = (idx / (timelineEntries.length - 1 || 1)) * 500;
                const y = 100 - (entry[1] / (maxClicksInDay || 1)) * 80;
                return (
                  <circle
                    key={idx}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="#FFF"
                    stroke="var(--primary)"
                    strokeWidth="2"
                  />
                );
              })}

              <defs>
                <linearGradient id="gradient-glow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" />
                  <stop offset="100%" stopColor="transparent" />
                </linearGradient>
              </defs>
            </svg>

            {/* X-Axis labels */}
            <div style={styles.xAxis}>
              {timelineEntries.map((entry, idx) => {
                // Show max 5 dates to avoid clutter
                const step = Math.ceil(timelineEntries.length / 5);
                if (idx % step !== 0 && idx !== timelineEntries.length - 1) return null;
                const date = new Date(entry[0]);
                const formattedDate = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
                return (
                  <span key={idx} style={styles.xLabel}>
                    {formattedDate} ({entry[1]})
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grid of breakdowns */}
      <div style={styles.breakdownGrid}>
        
        {/* Referrers */}
        <div className="glass-panel analytics-card" style={styles.breakdownCard}>
          <div style={styles.breakdownHeader}>
            <Globe size={18} color="var(--primary)" />
            <h4 style={styles.breakdownTitle}>Referrer Channels</h4>
          </div>
          <div style={styles.barList}>
            {sortedReferrers.length === 0 ? (
              <p style={styles.noData}>No referrer data available</p>
            ) : (
              sortedReferrers.slice(0, 5).map(([ref, count]) => {
                const percent = getPercentage(count);
                return (
                  <div key={ref} style={styles.barItem}>
                    <div style={styles.barLabels}>
                      <span style={styles.barName} title={ref}>{ref}</span>
                      <span style={styles.barVal}>{count} ({percent}%)</span>
                    </div>
                    <div style={styles.barTrack}>
                      <div style={{ ...styles.barFill, width: `${percent}%`, backgroundColor: "var(--primary)" }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Devices */}
        <div className="glass-panel analytics-card" style={styles.breakdownCard}>
          <div style={styles.breakdownHeader}>
            <Laptop size={18} color="var(--accent-blue)" />
            <h4 style={styles.breakdownTitle}>Device Categories</h4>
          </div>
          <div style={styles.barList}>
            {Object.entries(devices || {}).map(([dev, count]) => {
              const percent = getPercentage(count);
              return (
                <div key={dev} style={styles.barItem}>
                  <div style={styles.barLabels}>
                    <span style={styles.barName}>{dev}</span>
                    <span style={styles.barVal}>{count} ({percent}%)</span>
                  </div>
                  <div style={styles.barTrack}>
                    <div style={{ ...styles.barFill, width: `${percent}%`, backgroundColor: "var(--accent-blue)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Browsers */}
        <div className="glass-panel analytics-card" style={styles.breakdownCard}>
          <div style={styles.breakdownHeader}>
            <Chrome size={18} color="var(--accent-purple)" />
            <h4 style={styles.breakdownTitle}>Top Web Browsers</h4>
          </div>
          <div style={styles.barList}>
            {sortedBrowsers.length === 0 ? (
              <p style={styles.noData}>No browser logs recorded</p>
            ) : (
              sortedBrowsers.slice(0, 5).map(([br, count]) => {
                const percent = getPercentage(count);
                return (
                  <div key={br} style={styles.barItem}>
                    <div style={styles.barLabels}>
                      <span style={styles.barName}>{br}</span>
                      <span style={styles.barVal}>{count} ({percent}%)</span>
                    </div>
                    <div style={styles.barTrack}>
                      <div style={{ ...styles.barFill, width: `${percent}%`, backgroundColor: "var(--accent-purple)" }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Operating Systems */}
        <div className="glass-panel analytics-card" style={styles.breakdownCard}>
          <div style={styles.breakdownHeader}>
            <Laptop size={18} color="var(--secondary)" />
            <h4 style={styles.breakdownTitle}>Operating Systems</h4>
          </div>
          <div style={styles.barList}>
            {sortedOS.length === 0 ? (
              <p style={styles.noData}>No system logs recorded</p>
            ) : (
              sortedOS.slice(0, 5).map(([osName, count]) => {
                const percent = getPercentage(count);
                return (
                  <div key={osName} style={styles.barItem}>
                    <div style={styles.barLabels}>
                      <span style={styles.barName}>{osName}</span>
                      <span style={styles.barVal}>{count} ({percent}%)</span>
                    </div>
                    <div style={styles.barTrack}>
                      <div style={{ ...styles.barFill, width: `${percent}%`, backgroundColor: "var(--secondary)" }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

const styles = {
  container: {
    width: "100%",
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "0 16px 48px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "24px",
    animation: "slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards",
  },
  loadingWrapper: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "400px",
    gap: "16px",
  },
  spin: {
    animation: "spinner 1s linear infinite",
  },
  loadingText: {
    color: "var(--text-muted)",
    fontSize: "0.95rem",
    fontWeight: "500",
  },
  backBtn: {
    background: "transparent",
    border: "none",
    color: "var(--text-muted)",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "0.9rem",
    fontWeight: "500",
    width: "fit-content",
    transition: "color 0.2s ease",
  },
  infoCard: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  infoHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    borderBottom: "1px solid var(--border-muted)",
    paddingBottom: "14px",
  },
  titleGroup: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    minWidth: 0,
  },
  linkTitle: {
    fontSize: "1.4rem",
    fontWeight: "800",
    color: "var(--text-main)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  dateLabel: {
    fontSize: "0.8rem",
    color: "var(--text-dark)",
    fontWeight: "600",
  },
  urlRow: {
    display: "flex",
    gap: "12px",
    fontSize: "0.9rem",
    alignItems: "baseline",
  },
  urlSub: {
    color: "var(--text-muted)",
    width: "100px",
    flexShrink: 0,
    fontWeight: "600",
  },
  shortUrl: {
    color: "var(--primary)",
    fontWeight: "700",
    textDecoration: "none",
    wordBreak: "break-all",
  },
  originalUrl: {
    color: "var(--text-main)",
    wordBreak: "break-all",
    opacity: 0.95,
  },
  metricsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "20px",
  },
  metricCard: {
    padding: "22px 26px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  metricLabel: {
    fontSize: "0.78rem",
    fontWeight: "700",
    color: "var(--text-muted)",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  metricValGroup: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metricValue: {
    fontSize: "2.3rem",
    fontWeight: "800",
    color: "var(--text-main)",
    fontFamily: "'Outfit', sans-serif",
    lineHeight: "1",
  },
  metricIconBox: {
    background: "rgba(255, 255, 255, 0.03)",
    padding: "10px",
    borderRadius: "10px",
    border: "1px solid var(--border-muted)",
  },
  chartPanel: {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  chartTitle: {
    fontSize: "1.1rem",
    fontWeight: "700",
    color: "var(--text-main)",
  },
  emptyChart: {
    padding: "36px",
    textAlign: "center",
    color: "var(--text-muted)",
    fontSize: "0.85rem",
    background: "rgba(255,255,255,0.01)",
    border: "1px dashed var(--border-muted)",
    borderRadius: "10px",
  },
  chartContainer: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  svg: {
    width: "100%",
    height: "auto",
    overflow: "visible",
  },
  xAxis: {
    display: "flex",
    justifyContent: "space-between",
    paddingTop: "12px",
    borderTop: "1px solid var(--border-muted)",
    marginTop: "8px",
  },
  xLabel: {
    fontSize: "0.72rem",
    color: "var(--text-muted)",
    fontWeight: "600",
  },
  breakdownGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "20px",
  },
  breakdownCard: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },
  breakdownHeader: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    borderBottom: "1px solid var(--border-muted)",
    paddingBottom: "10px",
  },
  breakdownTitle: {
    fontSize: "0.95rem",
    fontWeight: "700",
    color: "var(--text-main)",
  },
  barList: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  noData: {
    fontSize: "0.82rem",
    color: "var(--text-dark)",
    textAlign: "center",
    padding: "12px 0",
  },
  barItem: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  barLabels: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "0.82rem",
    fontWeight: "500",
  },
  barName: {
    color: "var(--text-main)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: "180px",
  },
  barVal: {
    color: "var(--text-muted)",
    flexShrink: 0,
  },
  barTrack: {
    height: "6px",
    background: "rgba(255, 255, 255, 0.03)",
    borderRadius: "3px",
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: "3px",
    transition: "width 1s ease-out",
  }
};
