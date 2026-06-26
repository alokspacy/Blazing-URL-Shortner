import ShortUrl from "../models/shorturl.model.js";
import { getDBStatus } from "../config/db.config.js";

// In-memory fallback store
const memoryUrls = [];
let nextUrlId = 1;

export const urlDAO = {
  async findByShortId(shortId) {
    const useMongo = getDBStatus();
    if (useMongo) {
      return await ShortUrl.findOne({ shortId });
    } else {
      const url = memoryUrls.find(u => u.shortId === shortId);
      return url ? { ...url } : null;
    }
  },

  async findByCustomAlias(customAlias) {
    if (!customAlias) return null;
    const useMongo = getDBStatus();
    if (useMongo) {
      return await ShortUrl.findOne({ customAlias });
    } else {
      const url = memoryUrls.find(u => u.customAlias === customAlias);
      return url ? { ...url } : null;
    }
  },

  async create({ originalUrl, shortId, customAlias, title, createdBy }) {
    const useMongo = getDBStatus();
    if (useMongo) {
      const newUrl = new ShortUrl({
        originalUrl,
        shortId,
        customAlias: customAlias || null,
        title: title || "",
        createdBy: createdBy || null
      });
      return await newUrl.save();
    } else {
      const newUrl = {
        _id: `mem_url_${nextUrlId++}`,
        originalUrl,
        shortId,
        customAlias: customAlias || null,
        title: title || "",
        createdBy: createdBy || null,
        createdAt: new Date(),
        clicks: 0,
        analytics: []
      };
      memoryUrls.push(newUrl);
      return { ...newUrl };
    }
  },

  async findByUser(userId) {
    const useMongo = getDBStatus();
    if (useMongo) {
      return await ShortUrl.find({ createdBy: userId }).sort({ createdAt: -1 });
    } else {
      return memoryUrls
        .filter(u => u.createdBy === userId || (u.createdBy && u.createdBy.toString() === userId.toString()))
        .sort((a, b) => b.createdAt - a.createdAt);
    }
  },

  async delete(shortId, userId) {
    const useMongo = getDBStatus();
    if (useMongo) {
      const query = { shortId };
      if (userId) {
        query.createdBy = userId;
      }
      return await ShortUrl.findOneAndDelete(query);
    } else {
      const index = memoryUrls.findIndex(u => {
        if (u.shortId !== shortId) return false;
        if (userId) {
          return u.createdBy === userId || (u.createdBy && u.createdBy.toString() === userId.toString());
        }
        return true;
      });

      if (index === -1) return null;
      const deleted = memoryUrls.splice(index, 1);
      return deleted[0];
    }
  },

  async recordClick(shortId, analyticData) {
    const useMongo = getDBStatus();
    if (useMongo) {
      return await ShortUrl.findOneAndUpdate(
        { shortId },
        {
          $inc: { clicks: 1 },
          $push: { analytics: analyticData }
        },
        { new: true }
      );
    } else {
      const url = memoryUrls.find(u => u.shortId === shortId);
      if (!url) return null;
      url.clicks += 1;
      const newAnalytic = {
        _id: `mem_anl_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        timestamp: new Date(),
        ...analyticData
      };
      url.analytics.push(newAnalytic);
      return { ...url };
    }
  }
};
