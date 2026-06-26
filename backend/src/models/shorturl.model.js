import mongoose from "mongoose";

const clickAnalyticSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now
  },
  ip: {
    type: String,
    default: "Unknown"
  },
  userAgent: {
    type: String,
    default: "Unknown"
  },
  browser: {
    type: String,
    default: "Unknown"
  },
  os: {
    type: String,
    default: "Unknown"
  },
  device: {
    type: String,
    default: "Desktop"
  },
  referrer: {
    type: String,
    default: "Direct"
  }
});

const shortUrlSchema = new mongoose.Schema({
  originalUrl: {
    type: String,
    required: true,
    trim: true
  },
  shortId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  customAlias: {
    type: String,
    default: null,
    trim: true
  },
  title: {
    type: String,
    default: ""
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null // null indicates a guest user link
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  clicks: {
    type: Number,
    default: 0
  },
  analytics: [clickAnalyticSchema]
});

const ShortUrl = mongoose.models.ShortUrl || mongoose.model("ShortUrl", shortUrlSchema);
export default ShortUrl;
