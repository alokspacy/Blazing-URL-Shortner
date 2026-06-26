import { nanoid } from "nanoid";
import useragent from "useragent";
import { urlDAO } from "../dao/url.dao.js";

// Helper: Safely normalize and prefix URLs with http/https
function normalizeUrl(url) {
  let cleanUrl = url.trim();
  if (!/^https?:\/\//i.test(cleanUrl)) {
    cleanUrl = "http://" + cleanUrl;
  }
  return cleanUrl;
}

// Helper: Fetch webpage title asynchronously with a timeout
async function fetchPageTitle(url) {
  try {
    const cleanUrl = normalizeUrl(url);
    const urlObj = new URL(cleanUrl);
    
    // Asynchronous native fetch with 1.8 second abort signal
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1800);

    const response = await fetch(cleanUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) BlazingShortenerBot/1.0"
      }
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      return urlObj.hostname;
    }

    const text = await response.text();
    const match = text.match(/<title[^>]*>([^<]+)<\/title>/i);
    
    if (match && match[1]) {
      return match[1].trim();
    }
    
    return urlObj.hostname;
  } catch (error) {
    // Return domain on network failure or timeout
    try {
      return new URL(normalizeUrl(url)).hostname;
    } catch {
      return "Untitled Link";
    }
  }
}

export async function shortenUrl(req, res) {
  const { originalUrl, customAlias } = req.body;

  if (!originalUrl) {
    return res.status(400).json({ error: "Original URL is required" });
  }

  // Validate URL format
  let cleanUrl;
  try {
    cleanUrl = normalizeUrl(originalUrl);
    new URL(cleanUrl); // standard URL parser check
  } catch (err) {
    return res.status(400).json({ error: "Invalid URL structure. Please enter a valid website address" });
  }

  try {
    let shortId;

    if (customAlias) {
      // Validate custom alias structure (alphanumeric and dashes/underscores only)
      const aliasRegex = /^[a-zA-Z0-9-_]+$/;
      if (!aliasRegex.test(customAlias)) {
        return res.status(400).json({
          error: "Custom alias can only contain letters, numbers, hyphens (-) and underscores (_)"
        });
      }

      if (customAlias.length < 3 || customAlias.length > 30) {
        return res.status(400).json({ error: "Custom alias must be between 3 and 30 characters" });
      }

      // Check for collision with custom alias or shortId
      const existingAlias = await urlDAO.findByCustomAlias(customAlias);
      const existingShortId = await urlDAO.findByShortId(customAlias);
      if (existingAlias || existingShortId) {
        return res.status(400).json({ error: "This custom alias is already taken. Try another one!" });
      }

      shortId = customAlias;
    } else {
      // Generate standard nano shortId
      let uniqueIdFound = false;
      let attempts = 0;
      
      while (!uniqueIdFound && attempts < 5) {
        const potentialId = nanoid(7); // length 7
        const existing = await urlDAO.findByShortId(potentialId);
        const existingAlias = await urlDAO.findByCustomAlias(potentialId);
        
        if (!existing && !existingAlias) {
          shortId = potentialId;
          uniqueIdFound = true;
        }
        attempts++;
      }

      if (!shortId) {
        return res.status(500).json({ error: "Failed to generate unique short link ID. Please try again" });
      }
    }

    // Attempt to scrape title
    const title = await fetchPageTitle(cleanUrl);

    // Save record
    const createdBy = req.user ? req.user.id : null;
    const newUrl = await urlDAO.create({
      originalUrl: cleanUrl,
      shortId,
      customAlias: customAlias || null,
      title,
      createdBy
    });

    return res.status(201).json({
      message: "Short link created successfully",
      url: newUrl
    });
  } catch (error) {
    console.error("ShortenUrl error:", error);
    return res.status(500).json({ error: "Server error occurred while shortening the URL" });
  }
}

export async function getMyUrls(req, res) {
  try {
    const urls = await urlDAO.findByUser(req.user.id);
    return res.json({ urls });
  } catch (error) {
    console.error("getMyUrls error:", error);
    return res.status(500).json({ error: "Server error occurred while fetching your links" });
  }
}

export async function deleteUrl(req, res) {
  const { shortId } = req.params;
  const userId = req.user ? req.user.id : null;

  try {
    const deletedUrl = await urlDAO.delete(shortId, userId);
    if (!deletedUrl) {
      return res.status(404).json({ error: "URL not found or unauthorized to delete this link" });
    }

    return res.json({ message: "Link deleted successfully", shortId });
  } catch (error) {
    console.error("deleteUrl error:", error);
    return res.status(500).json({ error: "Server error occurred while deleting the link" });
  }
}

export async function getUrlAnalytics(req, res) {
  const { shortId } = req.params;
  const userId = req.user ? req.user.id : null;

  try {
    const url = await urlDAO.findByShortId(shortId);
    if (!url) {
      return res.status(404).json({ error: "URL not found" });
    }

    // Verify authorization: only the creator can view analytics (if it was created by a user)
    if (url.createdBy && (!userId || url.createdBy.toString() !== userId.toString())) {
      return res.status(403).json({ error: "Access denied. Only the link owner can view its statistics" });
    }

    // Compute basic totals
    const totalClicks = url.clicks;
    const analyticsList = url.analytics || [];

    // Unique clicks based on IP
    const uniqueIps = new Set(analyticsList.map(a => a.ip));
    const uniqueClicks = uniqueIps.size;

    // Breakdown maps
    const referrers = {};
    const browsers = {};
    const operatingSystems = {};
    const devices = { Desktop: 0, Mobile: 0, Tablet: 0 };
    const timeline = {}; // date string -> clicks count

    analyticsList.forEach(click => {
      // Referrers
      const ref = click.referrer || "Direct";
      referrers[ref] = (referrers[ref] || 0) + 1;

      // Browsers
      const br = click.browser || "Unknown";
      browsers[br] = (browsers[br] || 0) + 1;

      // OS
      const osSystem = click.os || "Unknown";
      operatingSystems[osSystem] = (operatingSystems[osSystem] || 0) + 1;

      // Devices
      const dev = click.device || "Desktop";
      devices[dev] = (devices[dev] || 0) + 1;

      // Timeline (group by YYYY-MM-DD local dates)
      try {
        const dateStr = new Date(click.timestamp).toISOString().split("T")[0];
        timeline[dateStr] = (timeline[dateStr] || 0) + 1;
      } catch (e) {
        // ignore date parse issues
      }
    });

    return res.json({
      shortId: url.shortId,
      originalUrl: url.originalUrl,
      title: url.title,
      createdAt: url.createdAt,
      totalClicks,
      uniqueClicks,
      breakdowns: {
        referrers,
        browsers,
        operatingSystems,
        devices,
        timeline
      }
    });
  } catch (error) {
    console.error("getUrlAnalytics error:", error);
    return res.status(500).json({ error: "Server error occurred while preparing analytics" });
  }
}

export async function redirectUrl(req, res) {
  const { shortId } = req.params;

  try {
    const url = await urlDAO.findByShortId(shortId);
    if (!url) {
      // Redirect to frontend with an error status or serve a clean 404 page
      return res.status(404).send(`
        <html>
          <head>
            <title>Link Not Found - Blazing</title>
            <style>
              body { background: #0B0E14; color: #E2E8F0; font-family: sans-serif; display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100vh; margin: 0; }
              .card { background: rgba(30, 41, 59, 0.5); padding: 2rem; border-radius: 12px; text-align: center; border: 1px solid rgba(255, 255, 255, 0.08); box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3); }
              h1 { color: #FF6A00; margin-top: 0; }
              a { color: #38BDF8; text-decoration: none; }
            </style>
          </head>
          <body>
            <div class="card">
              <h1>Link Not Found</h1>
              <p>The shortened URL you are looking for does not exist or has expired.</p>
              <p><a href="${process.env.FRONTEND_URL || "http://localhost:5173"}">Go to Blazing URL Shortner</a></p>
            </div>
          </body>
        </html>
      `);
    }

    // Extract headers
    const userAgentHeader = req.headers["user-agent"] || "";
    const referrerHeader = req.headers["referer"] || "";

    // Parse User-Agent
    const agent = useragent.parse(userAgentHeader);
    const browser = agent.family;
    const os = agent.os.family;

    // Detect device category based on regex
    let device = "Desktop";
    if (/tablet|ipad|playbook|silk/i.test(userAgentHeader)) {
      device = "Tablet";
    } else if (/mobile|phone|iphone|ipod|android|blackberry|webos/i.test(userAgentHeader)) {
      device = "Mobile";
    }

    // Parse Referrer domain
    let referrer = "Direct";
    if (referrerHeader) {
      try {
        referrer = new URL(referrerHeader).hostname || "Other Referrer";
      } catch (e) {
        referrer = "Other Referrer";
      }
    }

    // Parse Client IP
    let ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "Unknown";
    if (ip.includes(",")) {
      ip = ip.split(",")[0].trim();
    }
    // Clean local IPv6 representation
    if (ip === "::1" || ip === "::ffff:127.0.0.1") {
      ip = "127.0.0.1";
    }

    const analyticData = {
      timestamp: new Date(),
      ip,
      userAgent: userAgentHeader,
      browser,
      os,
      device,
      referrer
    };

    // Save click event asynchronously so redirect is not blocked
    urlDAO.recordClick(shortId, analyticData)
      .catch(err => console.error(`Error saving analytic click event for ${shortId}:`, err));

    // Perform redirect
    return res.redirect(normalizeUrl(url.originalUrl));
  } catch (error) {
    console.error("RedirectUrl error:", error);
    return res.status(500).json({ error: "Server error during redirecting" });
  }
}
