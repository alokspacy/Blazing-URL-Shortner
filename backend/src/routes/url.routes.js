import express from "express";
import { shortenUrl, getMyUrls, deleteUrl, getUrlAnalytics } from "../controllers/url.controller.js";
import { authenticateToken, optionalAuthenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/shorten", optionalAuthenticateToken, shortenUrl);
router.get("/my-urls", authenticateToken, getMyUrls);
router.delete("/delete/:shortId", optionalAuthenticateToken, deleteUrl);
router.get("/analytics/:shortId", optionalAuthenticateToken, getUrlAnalytics);

export default router;
