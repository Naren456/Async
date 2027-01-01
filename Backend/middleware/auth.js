import crypto from "crypto";
import jwt from "jsonwebtoken";
import prisma from "../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET;

export const authenticate = (req, res, next) => {
  // Support both Authorization header and httpOnly cookie
  const authHeader = req.headers.authorization;
  let token = null;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }
  
  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded.userId; // attach user to request
    req.userRole = decoded.role; // if present
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// For scheduled jobs: Vercel Cron and GitHub Actions send "Authorization: Bearer <CRON_SECRET>"
export const requireCronSecret = (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("CRON_SECRET is not set - rejecting cron request");
    return res.status(503).json({ message: "Cron is not configured" });
  }
  const received = Buffer.from(req.headers.authorization || "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};

// Admin role check middleware - compose after authenticate to avoid double verification
export const requireAdmin = async (req, res, next) => {
  // First authenticate if not already done
  if (!req.user) {
    const authHeader = req.headers.authorization;
    let token = null;
    if (authHeader && authHeader.startsWith("Bearer ")) token = authHeader.split(" ")[1];
    else if (req.cookies?.token) token = req.cookies.token;
    
    if (!token) return res.status(401).json({ message: "No token provided" });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded.userId;
      req.userRole = decoded.role;
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  }
  
  try {
    // Always ask the DB: tokens live for 90 days, so their role can be out of date
    const user = await prisma.user.findUnique({ where: { id: req.user }, select: { role: true } });
    if (user?.role !== 'TEACHER') {
      return res.status(403).json({ message: "Admin access required" });
    }

    next();
  } catch (err) {
    return res.status(500).json({ message: "Error checking admin role" });
  }
};
