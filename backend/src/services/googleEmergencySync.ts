import { google } from "googleapis";
import { db } from "../db";
import dotenv from "dotenv";

dotenv.config();

/**
 * Normalizes GOOGLE_PRIVATE_KEY from env format
 */
function normalizePrivateKey(raw: string | undefined): string | null {
  if (!raw) return null;
  let key = raw;
  if ((key.startsWith('"') && key.endsWith('"')) ||
      (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  key = key.replace(/\\\\n/g, "\\n");
  key = key.replace(/\\n/g, "\n");
  return key.trim() || null;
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
    console.log("[EMERGENCY_SYNC] Fetching spreadsheet metadata...");
    const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
    const sheetTitle = process.env.EMERGENCY_GOOGLE_SHEET_NAME || spreadsheet.data.sheets?.[0]?.properties?.title;

    if (!sheetTitle) {
      throw new Error("Could not find any sheets in the emergency spreadsheet");
    }

    console.log(`[EMERGENCY_SYNC] Discovered sheet title: "${sheetTitle}"`);
    
    // Fetch all columns
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetTitle}!A:Z`, 
    });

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

    let importedCount = 0;
    let updatedCount = 0;
    let failedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowIndex = i + 2; // +1 for 0-indexing, +1 for header row skipped
      const rowIdentifier = `row_${rowIndex}`;

      // Check if we already successfully processed this row index
      const existingRow = await db.query(
        "SELECT id FROM users WHERE source = 'emergency_form' AND import_source = $1 LIMIT 1",
        [rowIdentifier]
      );

      if (existingRow.rowCount && existingRow.rowCount > 0) {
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

      try {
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
              import_source = $3,
              scan_time = $4,
              scanned_by_name = 'Emergency Registration',
              scanned_at = NOW(),
              name = COALESCE($5, name),
              city = COALESCE($6, city),
              organization = COALESCE($7, organization),
              gender = COALESCE($8, gender),
              age = COALESCE($9, age),
              address = COALESCE($10, address),
              state = COALESCE($11, state),
              pincode = COALESCE($12, pincode),
              time_preference = COALESCE($13, time_preference),
              tshirt_size = COALESCE($14, tshirt_size)
             WHERE id = $1`,
            [existingUser.rows[0].id, email, rowIdentifier, scanTime, name, city, organization, gender, age, address, state, pincode, timePreference, tshirtSize]
          );
          updatedCount++;
        } else {
          // INSERT new user
          console.log(`[EMERGENCY_INSERT] User does not exist. Inserting: ${email} (${mobile})`);
          await db.query(
            `INSERT INTO users (
              name, email, mobile, city, organization, gender, status, source,
              age, address, state, pincode, time_preference, tshirt_size,
              scan_time, scanned_by_name, scanned_at, qr_generated, email_sent, import_source
            ) VALUES ($1, $2, $3, $4, $5, $6, 'present', 'emergency_form', $7, $8, $9, $10, $11, $12, $13, 'Emergency Registration', NOW(), false, false, $14)`,
            [name, email, mobile, city, organization, gender, age, address, state, pincode, timePreference, tshirtSize, scanTime, rowIdentifier]
          );
          importedCount++;
        }
      } catch (err: any) {
        console.error(`[EMERGENCY_SYNC_ERROR] Failed at row ${rowIndex} (${email}):`, err.message);
        failedCount++;
      }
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
