import { Request, Response } from "express";
import { db } from "../db";
import { fetchGoogleSheetCsv } from "../services/importService";

const MAX_ROWS = 2000;
const INVALID_THRESHOLD_PERCENT = 20;

export async function fetchGoogleSheet(req: Request, res: Response): Promise<void> {
  try {
    const { url } = req.body;
    if (!url) {
      res.status(400).json({ success: false, message: "URL is required" });
      return;
    }

    const rows = await fetchGoogleSheetCsv(url);

    if (rows.length > MAX_ROWS) {
      res.status(400).json({ 
        success: false, 
        message: `Too many rows. Maximum supported import is ${MAX_ROWS} attendees.` 
      });
      return;
    }

    res.status(200).json({ success: true, data: rows });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function importPreview(req: Request, res: Response): Promise<void> {
  try {
    const { rows } = req.body;
    
    if (!Array.isArray(rows)) {
      res.status(400).json({ success: false, message: "Rows must be an array" });
      return;
    }

    if (rows.length > MAX_ROWS) {
      res.status(400).json({ 
        success: false, 
        message: `Too many rows. Maximum supported import is ${MAX_ROWS} attendees.` 
      });
      return;
    }

    const preview = [];
    let newCount = 0, upgradeCount = 0, skipCount = 0, protectedCount = 0, invalidCount = 0;

    // Fetch existing users to match efficiently
    const emails = rows.map(r => String(r.email || "").trim().toLowerCase()).filter(e => e);
    const mobiles = rows.map(r => String(r.mobile || "").trim()).filter(m => m);

    let existingUsers: any[] = [];
    if (emails.length > 0 || mobiles.length > 0) {
      const result = await db.query(
        `SELECT email, mobile, status, deleted_at FROM users 
         WHERE email = ANY($1) OR mobile = ANY($2)`,
        [emails, mobiles]
      );
      existingUsers = result.rows;
    }

    const existingMap = new Map();
    existingUsers.forEach(u => {
      const info = { status: u.status, deleted_at: u.deleted_at };
      if (u.email) existingMap.set(u.email.toLowerCase(), info);
      if (u.mobile) existingMap.set(u.mobile, info);
    });

    for (const row of rows) {
      const name = String(row.name || "").trim();
      const mobile = String(row.mobile || "").trim();
      const email = String(row.email || "").trim().toLowerCase();

      let action = "";
      let error = "";

      if (!name) { action = "invalid"; error = "Missing Name"; }
      else if (!mobile) { action = "invalid"; error = "Missing Mobile"; }
      else if (!email) { action = "invalid"; error = "Missing Email"; }
      
      // Basic email format check
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        action = "invalid"; error = "Invalid Email";
      }

      if (action === "invalid") {
        invalidCount++;
        preview.push({ ...row, action, error });
        continue;
      }

      const existing = existingMap.get(email) || existingMap.get(mobile);

      if (existing) {
        if (existing.deleted_at) {
          action = "skip";
          error = "Attendee was deleted";
          skipCount++;
        } else if (existing.status === "registration" || existing.status === "waiting") {
          action = "upgrade";
          upgradeCount++;
        } else if (existing.status === "selected") {
          action = "skip";
          skipCount++;
        } else if (existing.status === "present") {
          action = "protected";
          protectedCount++;
        }
      } else {
        action = "create";
        newCount++;
      }

      preview.push({ ...row, action, error });
    }

    res.status(200).json({
      success: true,
      data: {
        preview,
        summary: { newCount, upgradeCount, skipCount, protectedCount, invalidCount, totalRows: rows.length }
      }
    });

  } catch (error: any) {
    res.status(500).json({ success: false, message: "Preview generation failed", error: error.message });
  }
}

export async function importSelected(req: Request, res: Response): Promise<void> {
  let client;
  try {
    const { preview, source } = req.body;

    if (!Array.isArray(preview)) {
      res.status(400).json({ success: false, message: "Preview array is required" });
      return;
    }

    if (preview.length > MAX_ROWS) {
      res.status(400).json({ 
        success: false, 
        message: `Too many rows. Maximum supported import is ${MAX_ROWS} attendees.` 
      });
      return;
    }

    const invalidCount = preview.filter(r => r.action === "invalid").length;
    const totalRows = preview.length;

    // Rollback protection pre-check
    if (totalRows > 0 && (invalidCount / totalRows) * 100 >= INVALID_THRESHOLD_PERCENT) {
      res.status(400).json({
        success: false,
        message: `Import aborted safely.\nToo many invalid rows detected (${Math.round((invalidCount / totalRows) * 100)}%).\nPlease review your file and try again.`
      });
      return;
    }

    client = await db.connect();
    await client.query("BEGIN");

    let created = 0, upgraded = 0, skipped = 0, protectedCount = 0, criticalFailures = 0;

    for (const row of preview) {
      if (row.action === "skip") { skipped++; continue; }
      if (row.action === "protected") { protectedCount++; continue; }
      if (row.action === "invalid") { continue; } // already counted in pre-check, skip processing

      try {
        const name = String(row.name || "").trim();
        const mobile = String(row.mobile || "").trim();
        const email = String(row.email || "").trim().toLowerCase();
        
        // Extended attributes
        const age = row.age ? parseInt(row.age, 10) : null;
        const state = row.state ? String(row.state).trim() : null;
        const pincode = row.pincode ? String(row.pincode).trim() : null;
        const timePreference = row.timePreference ? String(row.timePreference).trim() : null;
        const tshirtSize = row.tshirtSize ? String(row.tshirtSize).trim() : null;
        
        // Existing common attributes
        const city = row.city ? String(row.city).trim() : null;
        const gender = row.gender ? String(row.gender).trim() : null;
        const address = row.address ? String(row.address).trim() : null;
        const organization = row.organization ? String(row.organization).trim() : null;

        if (row.action === "create") {
          await client.query(
            `INSERT INTO users (
              name, mobile, email, city, gender, address, organization,
              age, state, pincode, time_preference, tshirt_size, 
              status, email_sent, qr_generated, import_source, imported_at, source
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'selected', false, false, $13, NOW(), 'import')`,
            [name, mobile, email, city, gender, address, organization, age, state, pincode, timePreference, tshirtSize, source || "csv_import"]
          );
          created++;
        } else if (row.action === "upgrade") {
          // Server-side re-verify: ensure the record is not soft-deleted
          // (client-side preview.action cannot be trusted unconditionally)
          const recheck = await client.query(
            `SELECT id, deleted_at FROM users WHERE email = $1 OR mobile = $2 LIMIT 1`,
            [email, mobile]
          );
          if (recheck.rowCount === 0 || recheck.rows[0].deleted_at !== null) {
            skipped++;
          } else {
            // Merge non-null profile fields using COALESCE
            await client.query(
              `UPDATE users SET 
                status = 'selected',
                city = COALESCE($1, city),
                gender = COALESCE($2, gender),
                address = COALESCE($3, address),
                organization = COALESCE($4, organization),
                age = COALESCE($5, age),
                state = COALESCE($6, state),
                pincode = COALESCE($7, pincode),
                time_preference = COALESCE($8, time_preference),
                tshirt_size = COALESCE($9, tshirt_size),
                import_source = COALESCE($10, import_source),
                imported_at = NOW()
               WHERE email = $11 OR mobile = $12`,
              [city, gender, address, organization, age, state, pincode, timePreference, tshirtSize, source || "csv_import", email, mobile]
            );
            upgraded++;
          }
        }
      } catch (err: any) {
        console.error("DB Error:", err.message);
        criticalFailures++;
        if (criticalFailures >= 10) {
          await client.query("ROLLBACK");
          client.release();
          res.status(500).json({
            success: false,
            message: "Import aborted safely. Too many row failures detected. 0 records modified. Please review your file."
          });
          return;
        }
      }
    }

    await client.query("COMMIT");
    client.release();

    res.status(200).json({
      success: true,
      message: `Import complete: ${created} created, ${upgraded} upgraded, ${skipped} skipped.`,
      data: { created, upgraded, skipped, protectedCount, criticalFailures }
    });

  } catch (error: any) {
    if (client) {
      await client.query("ROLLBACK");
      client.release();
    }
    res.status(500).json({ success: false, message: "Import failed entirely. DB rolled back.", error: error.message });
  }
}
