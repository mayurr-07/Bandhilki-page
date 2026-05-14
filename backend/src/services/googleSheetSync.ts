import { google } from "googleapis";
import { db } from "../db";
import dotenv from "dotenv";

dotenv.config();

/**
 * Syncs registrations from a Google Sheet to the Bandhilki database.
 * Maps: Timestamp, Full Name, Email, Phone, City, College, Gender
 * to Bandhilki User Schema.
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
  
  // ─── Dynamic Sheet Discovery ───
  console.log("[GOOGLE_SYNC] Fetching spreadsheet metadata...");
  const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
  const sheetTitle = spreadsheet.data.sheets?.[0]?.properties?.title;

  if (!sheetTitle) {
    throw new Error("Could not find any sheets in the spreadsheet");
  }

  console.log(`[GOOGLE_SYNC] Using sheet: ${sheetTitle}`);
  
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetTitle}!A:G`, 
  });

  const allRows = response.data.values || [];
  console.log(`[GOOGLE_SYNC] Total rows found: ${allRows.length}`);

  // Skip header row programmatically
  const rows = allRows.length > 1 ? allRows.slice(1) : [];

  if (rows.length === 0) {
    console.log("[GOOGLE_SYNC] No new registrations found (excluding header).");
    return { imported: 0, duplicates: 0, totalRows: allRows.length };
  }

  let imported = 0;
  let duplicates = 0;

  for (const row of rows) {
    // Map based on Google Form column order:
    // 0: Timestamp, 1: Full Name, 2: Email, 3: Phone, 4: City, 5: College/Org, 6: Gender
    const [_, name, email, phone, city, organization, gender] = row;

    if (!email || !phone) {
      console.log("[SYNC] Skipping row with missing email/phone:", row);
      continue;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    try {
      // ─── Duplicate Check ───
      const existing = await db.query(
        "SELECT id FROM users WHERE email = $1 OR mobile = $2",
        [cleanEmail, cleanPhone]
      );

      if (existing.rowCount && existing.rowCount > 0) {
        duplicates++;
        continue;
      }

      // ─── Insert New User ───
      // status defaults to 'registration' in schema
      await db.query(
        `INSERT INTO users (name, email, mobile, city, organization, gender, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'registration')`,
        [name, cleanEmail, cleanPhone, city, organization, gender]
      );
      
      imported++;
    } catch (err) {
      console.error(`[SYNC] Error importing user ${cleanEmail}:`, err);
    }
  }

  console.log(`[GOOGLE_SYNC] Completed: ${imported} imported, ${duplicates} duplicates skipped.`);
  
  return {
    success: true,
    imported,
    duplicates,
    totalRows: rows.length,
  };
}
