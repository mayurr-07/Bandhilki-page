import { Router } from "express";
import { syncGoogleSheet } from "../services/googleSheetSync";

const router = Router();

/**
 * POST /api/sync/google
 * Manually triggers a synchronization from the configured Google Sheet.
 */
router.post("/google", async (_req, res) => {
  try {
    const stats = await syncGoogleSheet();
    res.json({
      success: true,
      message: stats.message || "Sync completed",
      data: stats
    });
  } catch (error: any) {
    console.error("[ROUTE] Sync Error:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message || "Internal server error during sync",
      data: {
        imported: 0,
        duplicates: 0,
        failed: 0,
        totalRows: 0
      }
    });
  }
});

export default router;
