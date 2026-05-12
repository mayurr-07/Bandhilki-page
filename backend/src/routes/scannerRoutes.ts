import { Router } from "express";
import { verifyQr, verifyByPayload, scannerStats } from "../controllers/scannerController";

const router = Router();

// POST /api/scanner/verify          — verify by raw qr_token string
router.post("/verify", verifyQr);

// POST /api/scanner/verify-payload  — verify by full JSON QR payload string
router.post("/verify-payload", verifyByPayload);

// GET  /api/scanner/stats           — real-time attendance counts
router.get("/stats", scannerStats);

export default router;
