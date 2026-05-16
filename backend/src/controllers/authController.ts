import { Request, Response } from "express";
import { loginAdmin, findAdminById } from "../services/authService";

// ─── POST /api/auth/login ──────────────────────────────────────────────────────
export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  if (!email || typeof email !== "string" || !email.includes("@")) {
    res.status(400).json({ success: false, message: "Valid email required" });
    return;
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    res.status(400).json({ success: false, message: "Password required (min 6 chars)" });
    return;
  }

  try {
    const result = await loginAdmin(email, password);

    if (!result.success) {
      if (result.reason === "disabled") {
        res.status(403).json({ success: false, message: "Account is disabled. Please contact administrator." });
      } else {
        // Use 401 rather than 404 — never reveal whether email exists
        res.status(401).json({ success: false, message: "Invalid email or password" });
      }
      return;
    }

    res.json({
      success: true,
      message: "Login successful",
      data: {
        token: result.data.token,
        admin: result.data.admin,
      },
    });
  } catch (error) {
    console.error("login error:", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Server error",
    });
  }
};

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
export const me = async (req: Request, res: Response): Promise<void> => {
  // req.admin is populated by requireAuth middleware
  const payload = req.admin;
  if (!payload) {
    res.status(401).json({ success: false, message: "Unauthorised" });
    return;
  }

  try {
    const admin = await findAdminById(payload.sub);
    if (!admin) {
      res.status(404).json({ success: false, message: "Admin not found" });
      return;
    }

    res.json({ success: true, data: { admin } });
  } catch (error) {
    console.error("me error:", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Server error",
    });
  }
};

// ─── POST /api/auth/logout ────────────────────────────────────────────────────
// JWT is stateless — logout is handled client-side by dropping the token.
// This endpoint gives the frontend a clean API surface to call.
export const logout = (_req: Request, res: Response): void => {
  res.json({ success: true, message: "Logged out successfully" });
};
