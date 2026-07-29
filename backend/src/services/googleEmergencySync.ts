import { google } from "googleapis";
import { db } from "../db";
import dotenv from "dotenv";

dotenv.config();

/**
 * Normalizes GOOGLE_PRIVATE_KEY from env format
 */
function normalizePrivateKey(raw: string | undefined): string | null {
  if (!raw) return null;

  let key = raw.trim();

  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }

  key = key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n");

  const match = key.match(/-----BEGIN PRIVATE KEY-----([\s\S]+?)-----END PRIVATE KEY-----/);
  if (!match) return key || null;

  let cleanBody = match[1].replace(/[^A-Za-z0-9+/=]/g, "");

  const rem = cleanBody.length % 4;
  if (rem !== 0) {
    cleanBody = cleanBody.slice(0, cleanBody.length - rem);
  }

  const lines = cleanBody.match(/.{1,64}/g) || [];
  return `-----BEGIN PRIVATE KEY-----\n${lines.join("\n")}\n-----END PRIVATE KEY-----\n`;
}

export async function syncGoogleEmergencySheet() {
  const spreadsheetId = process.env.EMERGENCY_GOOGLE_SHEET_ID;
  const clientEmail   = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey    = normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY);

  if (!spreadsheetId) {
    console.log("[EMERGENCY_SYNC] Skipped (EMERGENCY_GOOGLE_SHEET_ID not configured)");
    return { success: true, imported: 0, updated: 0, failed: 0, totalRows: 0, message: "Not configured" };
  }

  if (!clientEmail || !privateKey) {
    throw new Error("Missing Google service account credentials in environment variables");
  }

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: clientEmail,
      private_key: privateKey,
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });

  const sheets = google.sheets({ version: "v4", auth });
  
  try {
    // 1. Fetch checkpoint from admin_settings
    const checkpointRes = await db.query(
      "SELECT id, emergency_last_processed_row, emergency_last_processed_timestamp FROM admin_settings LIMIT 1"
    );

    let lastProcessedRow = 1;
    let settingsId = null;
    let latestProcessedTimestamp: Date | null = null;

    if (checkpointRes.rowCount && checkpointRes.rowCount > 0) {
      lastProcessedRow = checkpointRes.rows[0].emergency_last_processed_row;
      settingsId = checkpointRes.rows[0].id;
      if (checkpointRes.rows[0].emergency_last_processed_timestamp) {
        latestProcessedTimestamp = new Date(checkpointRes.rows[0].emergency_last_processed_timestamp);
      }
    }

    if (!settingsId) {
      const insertRes = await db.query("INSERT INTO admin_settings DEFAULT VALUES RETURNING id");
      settingsId = insertRes.rows[0].id;
    }

    // 2. Fetch Metadata — always use the REAL tab name from the API, not the configured name.
    // The configured name (EMERGENCY_GOOGLE_SHEET_NAME) is the spreadsheet FILE title, not the tab.
    // Using it directly as a range causes "Unable to parse range" errors.
    console.log("[EMERGENCY_SYNC] Fetching spreadsheet metadata...");
    const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
    const fileTitle = spreadsheet.data.properties?.title ?? "(unknown)";
    const allTabs = spreadsheet.data.sheets ?? [];
    console.log(`[EMERGENCY_SYNC] Discovered spreadsheet file title: "${fileTitle}"`);
    console.log(`[EMERGENCY_SYNC] Tabs available: ${allTabs.map(s => `"${s.properties?.title}"`).join(", ")}`);

    if (allTabs.length === 0) {
      throw new Error("Emergency spreadsheet has no worksheet tabs at all.");
    }

    // BUG FIX #1: Always resolve the sheet title from the actual tab list via the API.
    // EMERGENCY_GOOGLE_SHEET_NAME can optionally match a tab name; if it doesn't, fall back to first tab.
    const configuredSheetTitle = process.env.EMERGENCY_GOOGLE_SHEET_NAME;
    const matchedTab = allTabs.find(s => s.properties?.title === configuredSheetTitle);
    const sheetTitle = matchedTab?.properties?.title ?? allTabs[0].properties?.title ?? "";

    if (!sheetTitle) {
      throw new Error("Could not resolve a worksheet tab name in the emergency spreadsheet.");
    }

    if (!matchedTab && configuredSheetTitle) {
      console.warn(
        `[EMERGENCY_SYNC] EMERGENCY_GOOGLE_SHEET_NAME="${configuredSheetTitle}" did not match any tab. ` +
        `Using first tab instead: "${sheetTitle}". ` +
        `Note: EMERGENCY_GOOGLE_SHEET_NAME should be the TAB name, not the spreadsheet file title.`
      );
    }

    const range = `${sheetTitle}!A:Z`;
    console.log(`[EMERGENCY_SYNC] Using tab: "${sheetTitle}" | Range: "${range}"`);

    const response = await sheets.spreadsheets.values.get({ spreadsheetId, range });

    const allRows = response.data.values || [];
    console.log(`[EMERGENCY_SYNC] Total raw rows found: ${allRows.length}`);

    if (allRows.length === 0) {
      return { success: true, imported: 0, updated: 0, failed: 0, totalRows: 0, message: "Empty spreadsheet" };
    }

    // Dynamic header matching
    const headers = allRows[0].map(h => 
      String(h || "")
        .toLowerCase()
        .replace(/[^\w\s]/g, "")
        .replace(/\s+/g, ' ')
        .trim()
    );

    const findHeaderIndex = (aliases: string[]): number => {
      for (const alias of aliases) {
        const normalizedAlias = alias
          .toLowerCase()
          .replace(/[^\w\s]/g, "")
          .replace(/\s+/g, ' ')
          .trim();
        const idx = headers.indexOf(normalizedAlias);
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const nameIdx = findHeaderIndex(["Full Name", "FULL NAME", "Name", "full name", "full_name"]);
    const emailIdx = findHeaderIndex(["Email", "EMAIL", "email", "Email Address", "email address"]);
    const phoneIdx = findHeaderIndex(["Phone Number", "MOBILE NUMBER", "Mobile Number", "Phone", "Mobile", "phone number", "mobile number", "phone_number"]);
    const cityIdx = findHeaderIndex(["City", "CITY", "City?"]);
    const orgIdx = findHeaderIndex([
      "College / organisation ?",
      "College / organisation",
      "College/organisation",
      "College / organization ?",
      "College / organization",
      "Organization",
      "College",
      "college_organisation",
      "college / organisation ?"
    ]);
    const genderIdx = findHeaderIndex(["Gender", "GENDER", "Gender?"]);
    const ageIdx = findHeaderIndex(["Age", "AGE"]);
    const addressIdx = findHeaderIndex(["Address", "ADDRESS"]);
    const stateIdx = findHeaderIndex(["State", "STATE"]);
    const pincodeIdx = findHeaderIndex(["Pin code", "PINCODE", "Pincode", "pin_code", "pin code"]);
    const timePrefIdx = findHeaderIndex(["Time preference", "Time preference?", "Time_preference", "time_preference", "TIME PREFERECE", "time preferece", "TIME PREFERENCE"]);
    const tshirtIdx = findHeaderIndex(["T-shirt size", "Tshirt size", "T SHIRT SIZE", "t shirt size", "Tshirt_size", "T shirt size", "tshirt_size", "t-shirt size"]);
    const timestampIdx = findHeaderIndex(["Timestamp", "timestamp", "TIMESTAMP"]);

    console.log(`[EMERGENCY_SYNC] Header map: name=${nameIdx}, email=${emailIdx}, phone=${phoneIdx}, city=${cityIdx}, timestamp=${timestampIdx}`);
    if (nameIdx === -1 || emailIdx === -1 || phoneIdx === -1) {
      console.error(`[EMERGENCY_SYNC] CRITICAL: Required header(s) not found in sheet. Actual headers: ${JSON.stringify(allRows[0])}`);
      console.error(`[EMERGENCY_SYNC] Normalized headers seen: ${JSON.stringify(headers)}`);
    }

    const rows = allRows.length > 1 ? allRows.slice(1) : [];

    console.log(`[EMERGENCY_SYNC] Header row detected. Data rows available: ${rows.length}. lastProcessedRow checkpoint: ${lastProcessedRow}.`);

    // BUG FIX #2: Compare lastProcessedRow against rows.length (data rows only), not allRows.length.
    // allRows.length includes the header row, so for a sheet with 1 data row,
    // allRows.length=2 and lastProcessedRow=1 would WRONGLY satisfy >= and skip all rows.
    // The correct check: if lastProcessedRow >= (rows.length + 1) then we have already processed all data rows.
    // rowIndex of data rows starts at 2 (1=header, 2=first data row, etc.)
    // So if lastProcessedRow >= allRows.length, all rows including the last are already done.
    if (rows.length === 0) {
      console.log("[EMERGENCY_SYNC] No data rows exist in the sheet (only header or empty).");
      return { 
        success: true, 
        imported: 0, 
        updated: 0, 
        failed: 0, 
        totalRows: 0,
        message: "No data rows in emergency sheet."
      };
    }

    // Checkpoint comparison:
    // Case 1: Stale checkpoint (higher than total sheet rows, e.g. when changing spreadsheets or deleting rows)
    if (lastProcessedRow > allRows.length) {
      console.warn(
        `[EMERGENCY_SYNC] Stale checkpoint detected (lastProcessedRow=${lastProcessedRow} > totalRows=${allRows.length}). ` +
        `Auto-resetting checkpoint to 1 for current spreadsheet.`
      );
      lastProcessedRow = 1;
      await db.query(
        "UPDATE admin_settings SET emergency_last_processed_row = 1, emergency_last_processed_timestamp = NULL WHERE id = $1",
        [settingsId]
      );
    }

    // Case 2: All rows up to date
    if (lastProcessedRow === allRows.length) {
      console.log(`[EMERGENCY_SYNC] All rows already processed. lastProcessedRow=${lastProcessedRow}, total=${allRows.length}. Nothing to do.`);
      return { 
        success: true, 
        imported: 0, 
        updated: 0, 
        failed: 0, 
        totalRows: rows.length,
        message: "No new emergency data rows found."
      };
    }

    let importedCount = 0;
    let updatedCount = 0;
    let failedCount = 0;
    let latestProcessedRowIndex = lastProcessedRow;

    try {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowIndex = i + 2; // +1 for 0-indexing, +1 for header row skipped
        const rowIdentifier = `row_${rowIndex}`;

        if (rowIndex <= lastProcessedRow) {
          continue;
        }

        const getValue = (idx: number): string => {
          return idx !== -1 && idx < row.length ? String(row[idx]).trim() : "";
        };

        const rawName      = getValue(nameIdx);
        const rawEmail     = getValue(emailIdx);
        const rawPhone     = getValue(phoneIdx);
        const rawCity      = getValue(cityIdx);
        const rawOrg       = getValue(orgIdx);
        const rawGender    = getValue(genderIdx);
        const rawAge       = getValue(ageIdx);
        const rawAddr      = getValue(addressIdx);
        const rawState     = getValue(stateIdx);
        const rawPin       = getValue(pincodeIdx);
        const rawTime      = getValue(timePrefIdx);
        const rawTshirt    = getValue(tshirtIdx);
        const rawTimestamp = getValue(timestampIdx);

        // Validation: Required fields
        if (!rawEmail || !rawPhone || !rawName) {
          console.warn(`[EMERGENCY_ROW] Row ${rowIndex} missing required fields (Name/Email/Phone). Skipping.`);
          failedCount++;
          latestProcessedRowIndex = rowIndex;
          if (rawTimestamp) {
            const parsedDate = new Date(rawTimestamp);
            if (!isNaN(parsedDate.getTime())) {
              latestProcessedTimestamp = parsedDate;
            }
          }
          continue;
        }

        const name            = rawName;
        const email           = rawEmail.toLowerCase();
        const mobile          = rawPhone;
        const city            = rawCity || null;
        const organization    = rawOrg || null;
        const gender          = rawGender || null;
        const address         = rawAddr || null;
        const state           = rawState || null;
        const pincode         = rawPin || null;
        const timePreference  = rawTime || null;
        const tshirtSize      = rawTshirt || null;
        
        let age: number | null = null;
        if (rawAge) {
          const parsedAge = parseInt(rawAge, 10);
          if (!isNaN(parsedAge)) {
            age = parsedAge;
          }
        }

        let scanTime: Date = new Date();
        if (rawTimestamp) {
          const parsedDate = new Date(rawTimestamp);
          if (!isNaN(parsedDate.getTime())) {
            scanTime = parsedDate;
          }
        }

        // Look up if user already exists (by email OR phone)
        const existingUser = await db.query(
          "SELECT id FROM users WHERE email = $1 OR mobile = $2 LIMIT 1",
          [email, mobile]
        );

        if (existingUser.rowCount && existingUser.rowCount > 0) {
          // UPDATE existing user (Upsert path)
          console.log(`[EMERGENCY_UPSERT] User exists. Updating: ${email} (${mobile})`);
          await db.query(
            `UPDATE users SET
              status = 'present',
              source = 'emergency_form',
              import_source = $2,
              scan_time = $3,
              scanned_by_name = 'Emergency Registration',
              scanned_at = NOW(),
              name = COALESCE($4, name),
              city = COALESCE($5, city),
              organization = COALESCE($6, organization),
              gender = COALESCE($7, gender),
              age = COALESCE($8, age),
              address = COALESCE($9, address),
              state = COALESCE($10, state),
              pincode = COALESCE($11, pincode),
              time_preference = COALESCE($12, time_preference),
              tshirt_size = COALESCE($13, tshirt_size)
             WHERE id = $1`,
            [existingUser.rows[0].id, rowIdentifier, scanTime, name, city, organization, gender, age, address, state, pincode, timePreference, tshirtSize]
          );
          updatedCount++;
        } else {
          // INSERT new user
          console.log(`[EMERGENCY_INSERT] User does not exist. Inserting: ${email} (${mobile})`);
          await db.query(
            `INSERT INTO users (
              name, email, mobile, city, organization, gender, status, source,
              age, address, state, pincode, time_preference, tshirt_size,
              scan_time, scanned_by_name, scanned_at, qr_generated, email_sent, import_source, registered_at, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, 'present', 'emergency_form', $7, $8, $9, $10, $11, $12, $13, 'Emergency Registration', NOW(), false, false, $14, $13, $13)`,
            [name, email, mobile, city, organization, gender, age, address, state, pincode, timePreference, tshirtSize, scanTime, rowIdentifier]
          );
          importedCount++;
        }

        latestProcessedRowIndex = rowIndex;
        if (rawTimestamp) {
          const parsedDate = new Date(rawTimestamp);
          if (!isNaN(parsedDate.getTime())) {
            latestProcessedTimestamp = parsedDate;
          }
        }
      }

      // If loop completed successfully and we advanced the checkpoint
      if (latestProcessedRowIndex > lastProcessedRow) {
        console.log(`[EMERGENCY_SYNC] Saving checkpoint after successful run: row ${latestProcessedRowIndex}`);
        await db.query(
          `UPDATE admin_settings 
           SET emergency_last_processed_row = $1, emergency_last_processed_timestamp = $2 
           WHERE id = $3`,
          [latestProcessedRowIndex, latestProcessedTimestamp, settingsId]
        );
      }

    } catch (loopErr: any) {
      console.error(`[EMERGENCY_SYNC] Failure midway during sync:`, loopErr.message);
      if (latestProcessedRowIndex > lastProcessedRow) {
        console.log(`[EMERGENCY_SYNC] Saving last successful row index: ${latestProcessedRowIndex}`);
        try {
          await db.query(
            `UPDATE admin_settings 
             SET emergency_last_processed_row = $1, emergency_last_processed_timestamp = $2 
             WHERE id = $3`,
            [latestProcessedRowIndex, latestProcessedTimestamp, settingsId]
          );
        } catch (dbErr: any) {
          console.error(`[EMERGENCY_SYNC] Failed to write fallback checkpoint:`, dbErr.message);
        }
      }
      throw loopErr;
    }

    console.log(`[EMERGENCY_SYNC] Summary: ${importedCount} imported, ${updatedCount} updated, ${failedCount} failed.`);
    return {
      success: true,
      imported: importedCount,
      updated: updatedCount,
      failed: failedCount,
      totalRows: rows.length,
      message: `Emergency sync finished: ${importedCount} added, ${updatedCount} updated.`
    };

  } catch (error: any) {
    console.error("[EMERGENCY_SYNC] Critical system failure:", error.message || error);
    throw error;
  }
}
