import { syncGoogleSheet } from "./googleSheetSync";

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
}

export let autoSyncStatus: SyncStatus = {
  isRunning: false,
  lastSync: null,
  lastImported: 0,
  error: null,
  configValid: false,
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
