import { Router } from "express";
import { getRegistrations } from "../controllers/registrationController";
import { resendEmail } from "../controllers/userController";
import { requireRole } from "../middleware/authMiddleware";

const router = Router();

router.get("/", getRegistrations);
router.post("/:id/resend-email", requireRole(["admin"]), resendEmail);

export default router;
