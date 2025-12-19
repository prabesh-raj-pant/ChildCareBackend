import { verifyAccessToken } from "../service/auth.js";

/**
 * Bearer-only auth middleware for mobile clients.
 * Attaches decoded token payload to req.user.
 */
export async function restrictToLoggedinUserOnly(req, res, next) {
  try {
    const authHeader = req.headers?.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // normalize expected properties
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      raw: payload
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Unauthorized" });
  }
}