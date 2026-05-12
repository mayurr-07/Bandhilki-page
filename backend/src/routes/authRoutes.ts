import { Router } from "express";
import { login, me, logout } from "../controllers/authController";
import { requireAuth } from "../middleware/authMiddleware";

const router = Router();

// Public routes
router.post("/login",  login);
router.post("/logout", logout);

// Protected — requires valid JWT
router.get("/me", requireAuth, me);

export default router;
