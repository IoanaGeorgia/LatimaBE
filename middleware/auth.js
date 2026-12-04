import jwt from "jsonwebtoken";
import User from "../models/User.js";

const JWT_SECRET = process.env.JWT_SECRET || "latima_default_fallback_secret_key_123";

export const requireAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const foundUser = await User.findById(decoded.userId).select("-password");

    if (!foundUser) {
      return res.status(401).json({ error: "Unauthorized: User not found" });
    }

    req.user = foundUser;
    next();
  } catch (err) {
    return res.status(401).json({
      error: "Invalid or expired token",
      message: err.message,
    });
  }
};