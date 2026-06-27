import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fs from "fs";
import { userDAO } from "../dao/user.dao.js";
import { otpDAO } from "../dao/otp.dao.js";
import { sendSignupEmail, sendPasswordResetEmail } from "../services/email.service.js";

// Helper to sign JWT token
function signToken(userId, email) {
  const secret = process.env.JWT_SECRET || "super_secret_blazing_key_123";
  return jwt.sign({ id: userId, email }, secret, { expiresIn: "7d" });
}

let lastGeneratedOtp = { email: "", otp: "" };

// Helper to log OTP in terminal with visual border
function logOtpToConsole(email, otp, type) {
  const border = "=".repeat(60);
  const title = type === "signup" ? "🔥 BLAZING URL SHORTENER: SIGN UP VERIFICATION 🔥" : "🔑 BLAZING URL SHORTENER: PASSWORD RESET 🔑";
  console.log(`\n${border}`);
  console.log(title);
  console.log(`Email Target:  ${email}`);
  console.log(`OTP Code:      ${otp}`);
  console.log(`Expires In:    5 Minutes`);
  console.log(`${border}\n`);

  try {
    fs.writeFileSync("./otp_debug.txt", otp);
    lastGeneratedOtp = { email, otp };
  } catch (err) {
    console.error("Failed to write debug OTP to file:", err);
  }
}

export async function sendSignupOtp(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters long" });
  }

  try {
    const existingUser = await userDAO.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: "Email is already registered" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Generate 4-digit numeric OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    // Save OTP & hashed password pending validation
    otpDAO.saveOtp({ email, otp, type: "signup", pendingPassword: hashedPassword });

    // Attempt to send real email via Brevo
    const emailSent = await sendSignupEmail(email, otp);

    if (emailSent) {
      console.log(`✉️ Signup OTP successfully sent via Brevo to ${email}`);
    } else {
      // Fallback: print to console & file if Brevo is not configured or fails
      console.log("ℹ️ Brevo email service bypassed or failed. Falling back to local console/file logging.");
      logOtpToConsole(email, otp, "signup");
    }

    return res.json({
      message: emailSent ? "Verification OTP code sent to your email" : "Verification OTP code generated (Development Mode)",
      email,
      mode: emailSent ? "production" : "development"
    });
  } catch (error) {
    console.error("sendSignupOtp error:", error);
    return res.status(500).json({ error: "Internal server error while sending OTP" });
  }
}

export async function verifySignupOtp(req, res) {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ error: "Email and OTP code are required" });
  }

  try {
    const result = otpDAO.verifyOtp(email, otp, "signup");
    
    if (!result.success) {
      return res.status(400).json({ error: result.reason });
    }

    // Retrieve pending password hash and create user
    const pendingPassword = result.pendingPassword;
    const user = await userDAO.create({ email, password: pendingPassword });

    // Generate JWT token
    const token = signToken(user._id, user.email);

    return res.status(201).json({
      message: "Verification successful! Account registered",
      token,
      user: {
        id: user._id,
        email: user.email
      }
    });
  } catch (error) {
    console.error("verifySignupOtp error:", error);
    return res.status(500).json({ error: "Server error during registration confirmation" });
  }
}

export async function forgotPassword(req, res) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email address is required" });
  }

  try {
    const user = await userDAO.findByEmail(email);
    if (!user) {
      return res.status(400).json({ error: "No user found with this email address" });
    }

    // Generate 4-digit reset OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    // Save OTP
    otpDAO.saveOtp({ email, otp, type: "reset" });

    // Attempt to send real email via Brevo
    const emailSent = await sendPasswordResetEmail(email, otp);

    if (emailSent) {
      console.log(`✉️ Password reset OTP successfully sent via Brevo to ${email}`);
    } else {
      // Fallback: print to console & file if Brevo is not configured or fails
      console.log("ℹ️ Brevo email service bypassed or failed. Falling back to local console/file logging.");
      logOtpToConsole(email, otp, "reset");
    }

    return res.json({
      message: emailSent ? "Password reset OTP sent successfully" : "Password reset OTP generated (Development Mode)",
      email,
      mode: emailSent ? "production" : "development"
    });
  } catch (error) {
    console.error("forgotPassword error:", error);
    return res.status(500).json({ error: "Server error while processing password reset request" });
  }
}

export async function resetPassword(req, res) {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: "Email, OTP and new password are required" });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters long" });
  }

  try {
    const result = otpDAO.verifyOtp(email, otp, "reset");
    
    if (!result.success) {
      return res.status(400).json({ error: result.reason });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    const user = await userDAO.updatePassword(email, hashedPassword);
    if (!user) {
      return res.status(404).json({ error: "User not found to reset password" });
    }

    return res.json({
      message: "Password updated successfully! Please log in with your new password"
    });
  } catch (error) {
    console.error("resetPassword error:", error);
    return res.status(500).json({ error: "Server error occurred while resetting the password" });
  }
}

export async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const user = await userDAO.findByEmail(email);
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    // Generate token
    const token = signToken(user._id, user.email);

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email
      }
    });
  } catch (error) {
    console.error("Login controller error:", error);
    return res.status(500).json({ error: "Internal server error during login" });
  }
}

export async function getProfile(req, res) {
  // User is already attached by auth middleware
  return res.json({
    user: {
      id: req.user._id,
      email: req.user.email
    }
  });
}

export function getLastOtp(req, res) {
  return res.json(lastGeneratedOtp);
}
