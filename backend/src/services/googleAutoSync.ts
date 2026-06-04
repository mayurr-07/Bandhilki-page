import { syncGoogleSheet } from "./googleSheetSync";
import { syncGoogleEmergencySheet } from "./googleEmergencySync";

/**
 * PRODUCTION-GRADE Google Auto Sync Service
 * Runs on a 15-second interval to fetch new registrations from Google Forms.
 */

interface SyncStatus {
  isRunning: boolean;
  lastSync: string | null;
  lastImported: number;
  error: string | null;
  configValid: boolean;
  
  // Emergency sync status
  emergencyLastSync: string | null;
  emergencyLastImported: number;
  emergencyLastUpdated: number;
  emergencyError: string | null;
  emergencyConfigValid: boolean;
}

export let autoSyncStatus: SyncStatus = {
  isRunning: false,
  lastSync: null,
  lastImported: 0,
  error: null,
  configValid: false,

  emergencyLastSync: null,
  emergencyLastImported: 0,
  emergencyLastUpdated: 0,
  emergencyError: null,
  emergencyConfigValid: false,
};

let isSyncing = false;
let intervalId: NodeJS.Timeout | null = null;

export function startGoogleAutoSync() {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!spreadsheetId || !clientEmail || !privateKey) {
    console.log("[AUTO_SYNC] disabled (missing config)");
    autoSyncStatus.configValid = false;
    autoSyncStatus.error = "Missing Google config";
    return;
  }

  autoSyncStatus.configValid = true;
  autoSyncStatus.isRunning = true;
  autoSyncStatus.error = null;
  
  // Emergency sheet config validation
  const emergencySheetId = process.env.EMERGENCY_GOOGLE_SHEET_ID;
  autoSyncStatus.emergencyConfigValid = !!emergencySheetId;

  console.log("[AUTO_SYNC] starting (interval: 15s)...");

  // Initial run
  runSync();

  // Schedule interval
  intervalId = setInterval(runSync, 15000);
}

async function runSync() {
  if (isSyncing) {
    console.log("[AUTO_SYNC] skipped (already running)");
    return;
  }

  isSyncing = true;
  console.log("[AUTO_SYNC] running...");

  // 1. Run Main Sheet Sync
  try {
    const result = await syncGoogleSheet();
    autoSyncStatus.lastSync = new Date().toISOString();
    autoSyncStatus.lastImported = result.imported;
    autoSyncStatus.error = null;

    if (result.imported > 0) {
      console.log(`[AUTO_SYNC] success | imported: ${result.imported} | duplicates: ${result.duplicates} | failed: ${result.failed}`);
    } else {
      console.log("[AUTO_SYNC] no new registrations");
    }
  } catch (err: any) {
    console.error("[AUTO_SYNC_ERROR]", err.message);
    autoSyncStatus.error = err.message;
  }

  // 2. Run Emergency Sheet Sync
  try {
    const emergencySheetId = process.env.EMERGENCY_GOOGLE_SHEET_ID;
    if (emergencySheetId) {
      console.log("[AUTO_SYNC] running emergency sync...");
      const result = await syncGoogleEmergencySheet();
      autoSyncStatus.emergencyLastSync = new Date().toISOString();
      autoSyncStatus.emergencyLastImported = result.imported;
      autoSyncStatus.emergencyLastUpdated = result.updated;
      autoSyncStatus.emergencyError = null;

      if (result.imported > 0 || result.updated > 0) {
        console.log(`[AUTO_SYNC_EMERGENCY] success | imported: ${result.imported} | updated: ${result.updated} | failed: ${result.failed}`);
      } else {
        console.log("[AUTO_SYNC_EMERGENCY] no new emergency registrations");
      }
    } else {
      autoSyncStatus.emergencyConfigValid = false;
    }
  } catch (err: any) {
    console.error("[AUTO_SYNC_EMERGENCY_ERROR]", err.message);
    autoSyncStatus.emergencyError = err.message;
  } finally {
    isSyncing = false;
  }
}

export function stopGoogleAutoSync() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  autoSyncStatus.isRunning = false;
}

