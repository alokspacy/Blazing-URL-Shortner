import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./src/config/db.config.js";
import authRoutes from "./src/routes/auth.routes.js";
import urlRoutes from "./src/routes/url.routes.js";
import { redirectUrl } from "./src/controllers/url.controller.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to Database (or activate memory fallback)
connectDB();

// Middlewares
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve a basic API status
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Blazing URL Shortener API is healthy" });
});

// Auth Routes
app.use("/api/auth", authRoutes);

// Short URL CRUD & management Routes
app.use("/api/urls", urlRoutes);

// Main Redirect Route: GET /:shortId
app.get("/:shortId", redirectUrl);

// 404 Route
app.use((req, res, next) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Global Error Handler caught an error:", err);
  res.status(err.status || 500).json({
    error: err.message || "An unexpected server error occurred"
  });
});

app.listen(PORT, () => {
  console.log(`\n🔥 Blazing URL Shortener backend running on http://localhost:${PORT}`);
});
