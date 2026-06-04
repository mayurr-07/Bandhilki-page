import { Router } from "express";
import { syncGoogleSheet } from "../services/googleSheetSync";
import { syncGoogleEmergencySheet } from "../services/googleEmergencySync";
import { autoSyncStatus } from "../services/googleAutoSync";

const router = Router();

/**
 * POST /api/sync/google
 * Manually triggers a synchronization from the configured Google Sheet.
 */
router.post("/google", async (_req, res) => {
  try {
    const stats = await syncGoogleSheet();
    let emergencyStats = null;

    if (process.env.EMERGENCY_GOOGLE_SHEET_ID) {
      try {
        emergencyStats = await syncGoogleEmergencySheet();
      } catch (err: any) {
        console.error("[ROUTE] Emergency Sync Error:", err);
      }
    }

    res.json({
      success: true,
      message: stats.message || "Sync completed",
      data: {
        ...stats,
        emergency: emergencyStats
      }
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

/**
 * GET /api/sync/status
 * Returns the current status of the automatic background sync service.
 */
router.get("/status", (_req, res) => {
  res.json({
    success: true,
    data: autoSyncStatus
  });
});

export default router;
