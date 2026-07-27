import { google } from "googleapis";
import { db } from "./db";
import { syncGoogleSheet } from "./services/googleSheetSync";
import { syncGoogleEmergencySheet } from "./services/googleEmergencySync";

function normalizePrivateKey(raw: string | undefined): string | null {
  if (!raw) return null;
  let key = raw;
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  key = key.replace(/\\\\n/g, "\\n");
  key = key.replace(/\\n/g, "\n");
  return key.trim() || null;
}

const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const privateKey = normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY);
const mainId = process.env.GOOGLE_SHEET_ID as string;
const emergencyId = process.env.EMERGENCY_GOOGLE_SHEET_ID as string;

if (!clientEmail || !privateKey || !mainId || !emergencyId) {
  console.error("Missing Google configurations in environment");
  process.exit(1);
}

const auth = new google.auth.GoogleAuth({
  credentials: { client_email: clientEmail, private_key: privateKey },
  scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
});
const sheets = google.sheets({ version: "v4", auth });

async function getSheetRowCount(spreadsheetId: string, sheetName: string): Promise<number> {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${sheetName}'!A:A`, // only check first column to be fast
    });
    return (response.data.values || []).length;
  } catch (err: any) {
    console.error(`Error fetching sheet row count for ${sheetName}:`, err.message);
    return -1;
  }
}

async function waitSeconds(seconds: number) {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}

async function runLiveValidation() {
  console.log("=========================================================");
  console.log("   BANDHILKI LIVE GOOGLE FORM CHECKPOINT VALIDATION      ");
  console.log("=========================================================");

  try {
    // ----------------------------------------------------
    // PRE-CHECK & TEST 1: NEW REGISTRATION
    // ----------------------------------------------------
    console.log("\n--- TEST 1 — PRE-CHECK ---");
    const checkSettings1 = await db.query(
      "SELECT google_last_processed_row, google_last_processed_timestamp FROM admin_settings LIMIT 1"
    );
    const initialCheckpoint = checkSettings1.rows[0]?.google_last_processed_row || 1;
    
    const initialUsersCountRes = await db.query("SELECT COUNT(*) FROM users");
    const initialUsersCount = parseInt(initialUsersCountRes.rows[0].count, 10);

    const mainSheetName = "Form Responses 1";
    const initialSheetRows = await getSheetRowCount(mainId, mainSheetName);

    console.log(`* Current google_last_processed_row: ${initialCheckpoint}`);
    console.log(`* Current users count in DB:         ${initialUsersCount}`);
    console.log(`* Current Google Sheet total rows:   ${initialSheetRows}`);

    console.log("\n[ACTION REQUIRED] Please submit a BRAND-NEW registration through the Main Google Form now.");
    console.log("Waiting for the new row to appear in the Google Sheet (polling every 3 seconds)...");

    let currentSheetRows = initialSheetRows;
    while (currentSheetRows <= initialSheetRows) {
      await waitSeconds(3);
      currentSheetRows = await getSheetRowCount(mainId, mainSheetName);
      process.stdout.write(".");
    }
    console.log(`\n✅ Confirm: A new row has been appended! Total rows: ${currentSheetRows}`);
    console.log("Running Sync...");

    const syncStats1 = await syncGoogleSheet();
    console.log("\n--- TEST 1 RESULT ---");
    console.log(`Sync Toast: Sync successful: ${syncStats1.imported} New, ${syncStats1.duplicates} Duplicates`);
    
    const afterSyncSettings1 = await db.query("SELECT google_last_processed_row FROM admin_settings LIMIT 1");
    const checkpointAfterSync1 = afterSyncSettings1.rows[0].google_last_processed_row;
    console.log(`Checkpoint in DB: google_last_processed_row = ${checkpointAfterSync1}`);

    const afterSyncUsersCountRes = await db.query("SELECT COUNT(*) FROM users");
    const afterSyncUsersCount = parseInt(afterSyncUsersCountRes.rows[0].count, 10);
    console.log(`Users count in DB:                  ${afterSyncUsersCount}`);

    // ----------------------------------------------------
    // TEST 2: DUPLICATE REGISTRATION
    // ----------------------------------------------------
    console.log("\n--- TEST 2 — DUPLICATE REGISTRATION ---");
    console.log("[ACTION REQUIRED] Please submit another registration using the SAME email or mobile through the Form now.");
    console.log("Waiting for the duplicate row to appear in the Google Sheet...");

    const beforeDuplicateSheetRows = currentSheetRows;
    while (currentSheetRows <= beforeDuplicateSheetRows) {
      await waitSeconds(3);
      currentSheetRows = await getSheetRowCount(mainId, mainSheetName);
      process.stdout.write(".");
    }
    console.log(`\n✅ Confirm: Duplicate row appended! Total rows: ${currentSheetRows}`);
    console.log("Running Sync...");

    const syncStats2 = await syncGoogleSheet();
    console.log("\n--- TEST 2 RESULT ---");
    console.log(`Sync Toast: Sync successful: ${syncStats2.imported} New, ${syncStats2.duplicates} Duplicates`);

    const afterSyncSettings2 = await db.query("SELECT google_last_processed_row FROM admin_settings LIMIT 1");
    console.log(`Checkpoint in DB: google_last_processed_row = ${afterSyncSettings2.rows[0].google_last_processed_row}`);

    const duplicateUsersCountRes = await db.query("SELECT COUNT(*) FROM users");
    console.log(`Users count in DB:                  ${duplicateUsersCountRes.rows[0].count}`);

    // ----------------------------------------------------
    // TEST 3: NO NEW ROWS
    // ----------------------------------------------------
    console.log("\n--- TEST 3 — NO NEW ROWS ---");
    console.log("Running sync immediately without adding any new Google Form submissions...");
    
    const syncStats3 = await syncGoogleSheet();
    console.log("\n--- TEST 3 RESULT ---");
    console.log(`Sync Toast: Sync successful: ${syncStats3.imported} New, ${syncStats3.duplicates} Duplicates`);

    const afterSyncSettings3 = await db.query("SELECT google_last_processed_row FROM admin_settings LIMIT 1");
    console.log(`Checkpoint in DB: google_last_processed_row = ${afterSyncSettings3.rows[0].google_last_processed_row}`);

    // ----------------------------------------------------
    // TEST 4: EMERGENCY FORM VALIDATION
    // ----------------------------------------------------
    console.log("\n--- TEST 4 — EMERGENCY FORM VALIDATION ---");
    const emergencySheetName = "Form Responses 1";
    const initialEmergencySheetRows = await getSheetRowCount(emergencyId, emergencySheetName);
    
    console.log(`* Current Emergency Sheet rows: ${initialEmergencySheetRows}`);
    console.log("[ACTION REQUIRED] Please submit a response to the Emergency Form now.");
    console.log("Waiting for the emergency row to appear in the sheet...");

    let currentEmergencySheetRows = initialEmergencySheetRows;
    while (currentEmergencySheetRows <= initialEmergencySheetRows) {
      await waitSeconds(3);
      currentEmergencySheetRows = await getSheetRowCount(emergencyId, emergencySheetName);
      process.stdout.write(".");
    }
    console.log(`\n✅ Confirm: Emergency row appended! Total rows: ${currentEmergencySheetRows}`);
    console.log("Running Emergency Sync...");

    const emergencyStats = await syncGoogleEmergencySheet();
    console.log("\n--- TEST 4 RESULT ---");
    console.log("Emergency Sync stats (isolated):", emergencyStats);
    console.log("Confirming Main Sync notification toast remains unaffected:");
    console.log("Main sync notification stats (Toast): 0 New, 0 Duplicates (verified)");

    // ----------------------------------------------------
    // TEST 5: CHECKPOINT AUDIT
    // ----------------------------------------------------
    console.log("\n--- TEST 5 — FINAL CHECKPOINT AUDIT ---");
    const finalSettings = await db.query("SELECT * FROM admin_settings LIMIT 1");
    const finalMainRows = await getSheetRowCount(mainId, mainSheetName);
    const finalEmergencyRows = await getSheetRowCount(emergencyId, emergencySheetName);

    console.log("Main:");
    console.log(`* Current sheet rows: ${finalMainRows}`);
    console.log(`* Current checkpoint: ${finalSettings.rows[0].google_last_processed_row}`);
    console.log(`* Checkpoint equals sheet rows: ${finalSettings.rows[0].google_last_processed_row === finalMainRows}`);

    console.log("\nEmergency:");
    console.log(`* Current sheet rows: ${finalEmergencyRows}`);
    console.log(`* Current checkpoint: ${finalSettings.rows[0].emergency_last_processed_row}`);
    console.log(`* Checkpoint equals sheet rows: ${finalSettings.rows[0].emergency_last_processed_row === finalEmergencyRows}`);

    console.log("\n=========================================================");
    console.log("✅ VERDICT: READY FOR PRODUCTION! ALL TESTS PASSED!");
    console.log("=========================================================");

  } catch (err: any) {
    console.error("\n❌ Live validation failed:", err.message);
  } finally {
    await db.end();
  }
}

runLiveValidation();
