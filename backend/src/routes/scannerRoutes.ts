import { Router } from "express";
import { verifyQr, verifyByPayload, scannerStats, myScannerStats } from "../controllers/scannerController";

const router = Router();

// GET  /api/scanner/my-stats        — user specific attendance counts
router.get("/my-stats", myScannerStats);

// POST /api/scanner/verify          — verify by raw qr_token string
router.post("/verify", verifyQr);

// POST /api/scanner/verify-payload  — verify by full JSON QR payload string
router.post("/verify-payload", verifyByPayload);

// GET  /api/scanner/stats           — real-time attendance counts
router.get("/stats", scannerStats);

export default router;
