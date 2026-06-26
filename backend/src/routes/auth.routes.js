import express from "express";
import { 
  sendSignupOtp, 
  verifySignupOtp, 
  login, 
  getProfile, 
  forgotPassword, 
  resetPassword,
  getLastOtp
} from "../controllers/auth.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/send-otp", sendSignupOtp);
router.post("/verify-otp", verifySignupOtp);
router.post("/login", login);
router.get("/profile", authenticateToken, getProfile);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/last-otp", getLastOtp);

export default router;
