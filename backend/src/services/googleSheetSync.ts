import { google } from "googleapis";
import { db } from "../db";
import dotenv from "dotenv";

dotenv.config();

/**
 * PRODUCTION-GRADE Google Sheet Sync Service
 * Optimized for Bandhilki registration flow.
 */
export async function syncGoogleSheet() {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!spreadsheetId || !clientEmail || !privateKey) {
    throw new Error("Missing Google Sheets configuration in environment variables");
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
    // 1. Dynamic Sheet Discovery
    console.log("[GOOGLE_SYNC] Fetching spreadsheet metadata...");
    const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
    const sheetTitle = spreadsheet.data.sheets?.[0]?.properties?.title;

    if (!sheetTitle) {
      throw new Error("Could not find any sheets in the spreadsheet");
    }

    console.log(`[GOOGLE_SYNC] Discovered sheet title: "${sheetTitle}"`);
    
    // 2. Fetch Data
    // Range A:G covers: Timestamp, Name, Email, Phone, City, Organization, Gender
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetTitle}!A:G`, 
    });

    const allRows = response.data.values || [];
    console.log(`[GOOGLE_SYNC] Total raw rows found: ${allRows.length}`);

    // Programmatic Header Skipping
    const rows = allRows.length > 1 ? allRows.slice(1) : [];

    if (rows.length === 0) {
      console.log("[GOOGLE_SYNC] No data rows found to process.");
      return { 
        success: true, 
        imported: 0, 
        duplicates: 0, 
        failed: 0, 
        totalRows: allRows.length,
        message: "No new data rows found."
      };
    }

    let importedCount = 0;
    let duplicateCount = 0;
    let failedCount = 0;

    // 3. Process Rows
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowIndex = i + 2; // +1 for 0-indexing, +1 for header row skipped

      // Defensive Mapping (Column Order: 0:Timestamp, 1:Name, 2:Email, 3:Phone, 4:City, 5:College, 6:Gender)
      const rawName   = row[1];
      const rawEmail  = row[2];
      const rawPhone  = row[3];
      const rawCity   = row[4];
      const rawOrg    = row[5];
      const rawGender = row[6];

      // Validation
      if (!rawEmail || !rawPhone || !rawName) {
        console.warn(`[GOOGLE_ROW] Row ${rowIndex} missing required fields (Name/Email/Phone). Skipping.`);
        failedCount++;
        continue;
      }

      // Normalization
      const name         = String(rawName).trim();
      const email        = String(rawEmail).trim().toLowerCase();
      const mobile       = String(rawPhone).trim();
      const city         = rawCity ? String(rawCity).trim() : "";
      const organization = rawOrg ? String(rawOrg).trim() : "";
      const gender       = rawGender ? String(rawGender).trim() : "";

      try {
        // 4. Duplicate Detection (Email or Phone)
        const existing = await db.query(
          "SELECT id FROM users WHERE email = $1 OR mobile = $2 LIMIT 1",
          [email, mobile]
        );

        if (existing.rowCount && existing.rowCount > 0) {
          console.log(`[SYNC_DUPLICATE] User already exists: ${email} | ${mobile}`);
          duplicateCount++;
          continue;
        }

        // 5. Database Insertion
        console.log(`[DB_INSERT] Inserting user: ${email} (${mobile})`);
        
        const insertResult = await db.query(
          `INSERT INTO users (
            name, email, mobile, city, organization, gender, status, source
          ) VALUES ($1, $2, $3, $4, $5, $6, 'registration', 'google_form')
          RETURNING id`,
          [name, email, mobile, city, organization, gender]
        );

        const newId = insertResult.rows[0]?.id;
        if (newId) {
          console.log(`[SYNC_SUCCESS] Successfully imported row ${rowIndex}: ${email} (ID: ${newId})`);
          importedCount++;
        } else {
          throw new Error("Insert failed to return new ID");
        }

      } catch (err: any) {
        console.error(`[SYNC_ERROR] Failed at row ${rowIndex} (${email}):`, err.message);
        failedCount++;
      }
    }

    console.log(`[GOOGLE_SYNC] Summary: ${importedCount} imported, ${duplicateCount} duplicates, ${failedCount} failed.`);

    return {
      success: true,
      imported: importedCount,
      duplicates: duplicateCount,
      failed: failedCount,
      totalRows: rows.length,
      message: `Sync finished: ${importedCount} new registrations added.`
    };

  } catch (error: any) {
    console.error("[GOOGLE_SYNC] Critical system failure:", error);
    throw error;
  }
}
