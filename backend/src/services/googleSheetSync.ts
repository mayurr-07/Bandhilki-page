import { google } from "googleapis";
import { db } from "../db";
import dotenv from "dotenv";

dotenv.config();

/**
 * PRODUCTION-GRADE Google Sheet Sync Service
 * Optimized for Bandhilki registration flow.
 */
/**
 * Normalizes GOOGLE_PRIVATE_KEY from any Railway/env formatting case:
 *   Case A: literal \n characters  (-----BEGIN PRIVATE KEY-----\nMII...)
 *   Case B: real newlines already  (multiline string)
 *   Case C: wrapping quotes present ("-----BEGIN PRIVATE KEY-----\n...")
 *   Case D: mixed / double-escaped  (\\n)
 * Returns a valid PEM string with real newlines, or null if input is empty.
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

  // Base64 PKCS8 string must be divisible by 4. If extra artifact byte exists, trim remainder.
  const rem = cleanBody.length % 4;
  if (rem !== 0) {
    cleanBody = cleanBody.slice(0, cleanBody.length - rem);
  }

  const lines = cleanBody.match(/.{1,64}/g) || [];
  return `-----BEGIN PRIVATE KEY-----\n${lines.join("\n")}\n-----END PRIVATE KEY-----\n`;
}

export async function syncGoogleSheet() {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail   = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey    = normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY);


  if (!spreadsheetId || !clientEmail || !privateKey) {
    throw new Error("Missing Google Sheets configuration in environment variables");
  }

  if (!privateKey.includes("-----BEGIN PRIVATE KEY-----") ||
      !privateKey.includes("-----END PRIVATE KEY-----")) {
    throw new Error(
      "GOOGLE_PRIVATE_KEY is malformed: BEGIN/END markers missing. " +
      "Check Railway env var formatting."
    );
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
      "SELECT id, google_last_processed_row, google_last_processed_timestamp FROM admin_settings LIMIT 1"
    );

    let lastProcessedRow = 1;
    let settingsId = null;
    let latestProcessedTimestamp: Date | null = null;

    if (checkpointRes.rowCount && checkpointRes.rowCount > 0) {
      lastProcessedRow = checkpointRes.rows[0].google_last_processed_row;
      settingsId = checkpointRes.rows[0].id;
      if (checkpointRes.rows[0].google_last_processed_timestamp) {
        latestProcessedTimestamp = new Date(checkpointRes.rows[0].google_last_processed_timestamp);
      }
    }

    if (!settingsId) {
      const insertRes = await db.query("INSERT INTO admin_settings DEFAULT VALUES RETURNING id");
      settingsId = insertRes.rows[0].id;
    }

    // 2. Checkpoint safety check
    const userCountRes = await db.query("SELECT COUNT(*)::int as count FROM users");
    const usersCount = userCountRes.rows[0]?.count || 0;
    if (usersCount === 0 && lastProcessedRow > 1) {
      console.warn(`[SYNC_WARNING] Database empty but checkpoint exists.`);
    }

    // 3. Dynamic Sheet Discovery
    console.log("[GOOGLE_SYNC] Fetching spreadsheet metadata...");
    const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
    const sheetTitle = spreadsheet.data.sheets?.[0]?.properties?.title;

    if (!sheetTitle) {
      throw new Error("Could not find any sheets in the spreadsheet");
    }

    console.log(`[GOOGLE_SYNC] Discovered sheet title: "${sheetTitle}"`);
    
    // 4. Fetch Data
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetTitle}!A:Z`, 
    });

    const allRows = response.data.values || [];
    console.log(`[GOOGLE_SYNC] Total raw rows found: ${allRows.length}`);

    // Programmatic Header Extraction
    if (allRows.length === 0) {
      console.log("[GOOGLE_SYNC] Empty spreadsheet.");
      return { 
        success: true, 
        imported: 0, 
        duplicates: 0, 
        failed: 0, 
        totalRows: 0,
        message: "No data rows found."
      };
    }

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

    const nameIdx = findHeaderIndex(["Full Name", "Name", "full_name"]);
    const emailIdx = findHeaderIndex(["Email"]);
    const phoneIdx = findHeaderIndex(["Phone Number", "Phone", "Mobile", "Mobile Number", "phone_number"]);
    const cityIdx = findHeaderIndex(["City", "City?"]);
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
    const genderIdx = findHeaderIndex(["Gender", "Gender?"]);
    const ageIdx = findHeaderIndex(["Age"]);
    const addressIdx = findHeaderIndex(["Address"]);
    const stateIdx = findHeaderIndex(["State"]);
    const pincodeIdx = findHeaderIndex(["Pin code", "Pincode", "pin_code"]);
    const timePrefIdx = findHeaderIndex(["Time preference", "Time preference?", "Time_preference", "time_preference"]);
    const tshirtIdx = findHeaderIndex(["T-shirt size", "Tshirt size", "Tshirt_size", "T shirt size", "tshirt_size", "t-shirt size"]);
    const timestampIdx = findHeaderIndex(["Timestamp", "timestamp"]);

    const rows = allRows.length > 1 ? allRows.slice(1) : [];

    if (rows.length === 0) {
      console.log("[GOOGLE_SYNC] No data rows exist in sheet (only header or empty).");
      return { 
        success: true, 
        imported: 0, 
        duplicates: 0, 
        failed: 0, 
        totalRows: 0,
        message: "No data rows found."
      };
    }

    // Checkpoint comparison:
    // Case 1: Stale checkpoint (higher than total sheet rows, e.g. when changing spreadsheets or deleting rows)
    if (lastProcessedRow > allRows.length) {
      console.warn(
        `[GOOGLE_SYNC] Stale checkpoint detected (lastProcessedRow=${lastProcessedRow} > totalRows=${allRows.length}). ` +
        `Auto-resetting checkpoint to 1 for current spreadsheet.`
      );
      lastProcessedRow = 1;
      await db.query(
        "UPDATE admin_settings SET google_last_processed_row = 1, google_last_processed_timestamp = NULL WHERE id = $1",
        [settingsId]
      );
    }

    // Case 2: All rows up to date
    if (lastProcessedRow === allRows.length) {
      console.log(`[GOOGLE_SYNC] All rows already processed. lastProcessedRow=${lastProcessedRow}, total=${allRows.length}. Nothing to do.`);
      return { 
        success: true, 
        imported: 0, 
        duplicates: 0, 
        failed: 0, 
        totalRows: rows.length,
        message: "No new data rows found."
      };
    }

    let importedCount = 0;
    let duplicateCount = 0;
    let failedCount = 0;
    let latestProcessedRowIndex = lastProcessedRow;

    // 5. Process Rows
    try {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowIndex = i + 2; // +1 for 0-indexing, +1 for header row skipped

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

        // Validation
        if (!rawEmail || !rawPhone || !rawName) {
          console.warn(`[GOOGLE_ROW] Row ${rowIndex} missing required fields (Name/Email/Phone). Skipping.`);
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

        // Normalization
        const name            = rawName;
        const email           = rawEmail.toLowerCase();
        const mobile          = rawPhone;
        const city            = rawCity;
        const organization    = rawOrg;
        const gender          = rawGender;
        const address         = rawAddr;
        const state           = rawState;
        const pincode         = rawPin;
        const timePreference  = rawTime;
        const tshirtSize      = rawTshirt;
        
        let age: number | null = null;
        if (rawAge) {
          const parsedAge = parseInt(rawAge, 10);
          if (!isNaN(parsedAge)) {
            age = parsedAge;
          }
        }

        let registeredAt: Date = new Date();
        if (rawTimestamp) {
          const parsedDate = new Date(rawTimestamp);
          if (!isNaN(parsedDate.getTime())) {
            registeredAt = parsedDate;
          }
        }

        // 6. Duplicate Detection (Email or Phone)
        const existing = await db.query(
          "SELECT id FROM users WHERE email = $1 OR mobile = $2 LIMIT 1",
          [email, mobile]
        );

        if (existing.rowCount && existing.rowCount > 0) {
          console.log(`[SYNC_DUPLICATE] User already exists: ${email} | ${mobile}`);
          duplicateCount++;
          latestProcessedRowIndex = rowIndex;
          if (rawTimestamp) {
            const parsedDate = new Date(rawTimestamp);
            if (!isNaN(parsedDate.getTime())) {
              latestProcessedTimestamp = parsedDate;
            }
          }
          continue;
        }

        // 7. Database Insertion
        console.log(`[DB_INSERT] Inserting user: ${email} (${mobile})`);
        
        const insertResult = await db.query(
          `INSERT INTO users (
            name, email, mobile, city, organization, gender, status, source,
            age, address, state, pincode, time_preference, tshirt_size, registered_at, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, 'registration', 'google_form', $7, $8, $9, $10, $11, $12, $13, $13)
          RETURNING id`,
          [name, email, mobile, city, organization, gender, age, address, state, pincode, timePreference, tshirtSize, registeredAt]
        );

        const newId = insertResult.rows[0]?.id;
        if (newId) {
          console.log(`[SYNC_SUCCESS] Successfully imported row ${rowIndex}: ${email} (ID: ${newId})`);
          importedCount++;
          latestProcessedRowIndex = rowIndex;
          if (rawTimestamp) {
            const parsedDate = new Date(rawTimestamp);
            if (!isNaN(parsedDate.getTime())) {
              latestProcessedTimestamp = parsedDate;
            }
          }
        } else {
          throw new Error("Insert failed to return new ID");
        }
      }

      // If loop completed successfully and we advanced the checkpoint
      if (latestProcessedRowIndex > lastProcessedRow) {
        console.log(`[GOOGLE_SYNC] Saving checkpoint after successful run: row ${latestProcessedRowIndex}`);
        await db.query(
          `UPDATE admin_settings 
           SET google_last_processed_row = $1, google_last_processed_timestamp = $2 
           WHERE id = $3`,
          [latestProcessedRowIndex, latestProcessedTimestamp, settingsId]
        );
      }

    } catch (loopErr: any) {
      console.error(`[GOOGLE_SYNC] Failure midway during sync:`, loopErr.message);
      if (latestProcessedRowIndex > lastProcessedRow) {
        console.log(`[GOOGLE_SYNC] Saving last successful row index: ${latestProcessedRowIndex}`);
        try {
          await db.query(
            `UPDATE admin_settings 
             SET google_last_processed_row = $1, google_last_processed_timestamp = $2 
             WHERE id = $3`,
            [latestProcessedRowIndex, latestProcessedTimestamp, settingsId]
          );
        } catch (dbErr: any) {
          console.error(`[GOOGLE_SYNC] Failed to write fallback checkpoint:`, dbErr.message);
        }
      }
      throw loopErr;
    }

    // 8. In-memory sheet-wide duplicates audit
    const emailCounts = new Map<string, number>();
    const mobileCounts = new Map<string, number>();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const getValue = (idx: number): string => {
        return idx !== -1 && idx < row.length ? String(row[idx]).trim() : "";
      };
      const rawEmail = getValue(emailIdx);
      const rawPhone = getValue(phoneIdx);

      if (rawEmail) {
        const email = rawEmail.toLowerCase();
        emailCounts.set(email, (emailCounts.get(email) || 0) + 1);
      }
      if (rawPhone) {
        mobileCounts.set(rawPhone, (mobileCounts.get(rawPhone) || 0) + 1);
      }
    }

    let sheetDuplicateCount = 0;
    for (const count of emailCounts.values()) {
      if (count > 1) {
        sheetDuplicateCount += (count - 1);
      }
    }
    for (const count of mobileCounts.values()) {
      if (count > 1) {
        sheetDuplicateCount += (count - 1);
      }
    }

    console.log(`[GOOGLE_SYNC] Summary: ${importedCount} imported, ${sheetDuplicateCount} sheet duplicates, ${failedCount} failed.`);

    return {
      success: true,
      imported: importedCount,
      duplicates: sheetDuplicateCount,
      failed: failedCount,
      totalRows: rows.length,
      message: `Sync finished: ${importedCount} new registrations added.`
    };

  } catch (error: any) {
    console.error("[GOOGLE_SYNC] Critical system failure:", error);
    throw error;
  }
}
