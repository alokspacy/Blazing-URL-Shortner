import jwt from "jsonwebtoken";
import { userDAO } from "../dao/user.dao.js";

export async function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ error: "Access token is missing or invalid" });
  }

  try {
    const secret = process.env.JWT_SECRET || "super_secret_blazing_key_123";
    const decoded = jwt.verify(token, secret);
    
    const user = await userDAO.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: "User associated with this token no longer exists" });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("JWT verification error:", error.message);
    return res.status(403).json({ error: "Token is expired or invalid" });
  }
}

// Middleware that checks for a token but DOES NOT block if missing (optional authentication)
// Used so that guest users can shorten URLs without auth, but if they are logged in, we link it to their account.
export async function optionalAuthenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return next();
  }

  try {
    const secret = process.env.JWT_SECRET || "super_secret_blazing_key_123";
    const decoded = jwt.verify(token, secret);
    
    const user = await userDAO.findById(decoded.id);
    if (user) {
      req.user = user;
    }
    next();
  } catch (error) {
    // If token is invalid but provided, we just ignore it and treat as guest
    next();
  }
}
