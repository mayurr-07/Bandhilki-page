import { Request, Response, NextFunction } from "express";
import { verifyToken, findAdminById, type JwtPayload } from "../services/authService";

// ─── Augment Express Request ──────────────────────────────────────────────────
declare global {
  namespace Express {
    interface Request {
      admin?: JwtPayload;
    }
  }
}

// ─── requireAuth middleware ───────────────────────────────────────────────────
/**
 * Reads Bearer token from Authorization header.
 * Populates req.admin on success; returns 401 on any failure.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  console.log("[AuthMiddleware] Authorization header present:", !!header);

  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ success: false, message: "Unauthorised — no token provided" });
    return;
  }

  const token = header.slice(7).trim();

  try {
    const payload = verifyToken(token);

    // Confirm admin still exists in DB (catches deleted admins)
    const admin = await findAdminById(payload.sub);
    if (!admin) {
      res.status(401).json({ success: false, message: "Unauthorised — admin not found" });
      return;
    }

    if (!admin.is_active) {
      res.status(401).json({ success: false, message: "Unauthorised — account is disabled" });
      return;
    }

    req.admin = payload;
    next();
  } catch {
    res.status(401).json({ success: false, message: "Unauthorised — token invalid or expired" });
  }
}

// ─── requireRole middleware ───────────────────────────────────────────────────
/**
 * Restricts access to specific roles (e.g., ['admin']).
 * Must be used AFTER requireAuth.
 */
export function requireRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.admin) {
      res.status(401).json({ success: false, message: "Unauthorised — authentication required" });
      return;
    }

    if (!allowedRoles.includes(req.admin.role)) {
      res.status(403).json({
        success: false,
        message: `Forbidden — ${req.admin.role} role does not have access to this resource`,
      });
      return;
    }

    next();
  };
}
