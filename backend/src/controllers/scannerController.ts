import { Request, Response } from "express";
import { db } from "../db/index";

// ─── Shared response helper ───────────────────────────────────────────────────
const ok = (res: Response, data?: unknown, message?: string) => {
  const body: Record<string, unknown> = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  return res.json(body);
};

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

// ─── POST /api/scanner/verify ────────────────────────────────────────────────
/**
 * Token-based entry verification.
 * Accepts { token } in body; never accepts a userId directly —
 * the QR payload always goes through token lookup.
 */
export const verifyQr = async (req: Request, res: Response) => {
  console.log("[VERIFY BODY]", req.body);
  const { token } = req.body as { token?: string };

  if (!token || typeof token !== "string" || token.trim() === "") {
    return fail(res, 400, "Missing or invalid token in request body");
  }

  try {
    // Look up user by token (partial index makes this O(1) for large tables)
    const lookup = await db.query(
      `SELECT * FROM users WHERE qr_token = $1 AND deleted_at IS NULL LIMIT 1`,
      [token.trim()]
    );

    // CASE 4 — Token not found
    if (lookup.rowCount === 0) {
      console.log("[USER FOUND]", null);
      console.log("[SCANNER STATE]", "invalid");
      return res.json({
        success: true,
        scannerState: "invalid",
        message: "QR token not recognised",
        user: null,
      });
    }

    const user = lookup.rows[0];
    console.log("[USER FOUND]", user?.id);

    // CASE 2 — Already present (duplicate scan)
    if (user.status === "present") {
      console.log("[SCANNER STATE]", "duplicate");
      return res.json({
        success: true,
        scannerState: "duplicate",
        message: "Already checked in",
        user,
      });
    }

    // CASE 3 — Not authorised (waiting / registration)
    if (user.status === "waiting" || user.status === "registration") {
      console.log("[SCANNER STATE]", "invalid");
      return res.json({
        success: true,
        scannerState: "invalid",
        message: `Status '${user.status as string}' is not authorised for entry`,
        user,
      });
    }

    // CASE 1 — Selected → mark present
    const result = await db.query(
      `UPDATE users
       SET status = 'present', 
           scan_time = NOW(),
           scanned_by_user_id = $2,
           scanned_by_name = $3,
           scanned_at = NOW()
       WHERE id = $1
         AND deleted_at IS NULL
       RETURNING *`,
      [user.id as string, req.admin?.sub, req.admin?.name]
    );

    console.log("[SCANNER STATE]", "success");
    return res.json({
      success: true,
      scannerState: "success",
      message: "Attendance verified",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("[SCANNER ERROR]", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── POST /api/scanner/verify-by-payload ─────────────────────────────────────
/**
 * Accepts a raw JSON payload string emitted by the QR image.
 * Parses { type, userId, token } and delegates to token-lookup path.
 * This keeps the scanner backend-authoritative with a single round-trip.
 */
export const verifyByPayload = async (req: Request, res: Response) => {
  const { payload } = req.body as { payload?: string };

  if (!payload || typeof payload !== "string") {
    return fail(res, 400, "Missing payload");
  }

  try {
    let parsed: { type?: string; userId?: string; token?: string };
    try {
      parsed = JSON.parse(payload) as typeof parsed;
    } catch {
      return fail(res, 400, "Malformed QR payload — expected JSON");
    }

    if (parsed.type !== "BANDHILKI_ENTRY" || !parsed.token) {
      return fail(res, 400, "Not a valid BANDHILKI QR code");
    }

    // Delegate to token verification by reusing verifyQr logic inline
    const lookup = await db.query(
      `SELECT * FROM users WHERE qr_token = $1 AND deleted_at IS NULL LIMIT 1`,
      [parsed.token]
    );

    if (lookup.rowCount === 0) {
      return res.json({ success: true, scannerState: "invalid", message: "Token not found", user: null });
    }

    const user = lookup.rows[0];

    if (user.status === "present") {
      return res.json({ success: true, scannerState: "duplicate", message: "Already checked in", user });
    }

    if (user.status !== "selected") {
      return res.json({
        success: true,
        scannerState: "invalid",
        message: `Status '${user.status as string}' not authorised`,
        user,
      });
    }

    const result = await db.query(
      `UPDATE users 
       SET status = 'present', 
           scan_time = NOW(),
           scanned_by_user_id = $2,
           scanned_by_name = $3,
           scanned_at = NOW() 
       WHERE id = $1 
         AND deleted_at IS NULL
       RETURNING *`,
      [user.id as string, req.admin?.sub, req.admin?.name]
    );

    return res.json({ success: true, scannerState: "success", message: "Attendance verified", user: result.rows[0] });
  } catch (error) {
    console.error("[SCANNER ERROR]", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── GET /api/scanner/stats ───────────────────────────────────────────────────
export const scannerStats = async (_req: Request, res: Response) => {
  try {
    const result = await db.query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'present')    AS present_count,
        COUNT(*) FILTER (WHERE status = 'selected')   AS selected_count,
        COUNT(*) FILTER (WHERE status = 'waiting')    AS waiting_count,
        COUNT(*) FILTER (WHERE status = 'registration') AS registration_count,
        COUNT(*)                                       AS total
      FROM users
      WHERE deleted_at IS NULL
    `);
    ok(res, result.rows[0]);
  } catch (error) {
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};
// ─── GET /api/scanner/my-stats ──────────────────────────────────────────────
export const myScannerStats = async (req: Request, res: Response) => {
  try {
    const result = await db.query(
      `SELECT COUNT(*) as scan_count
       FROM users
       WHERE scanned_by_user_id = $1 AND deleted_at IS NULL`,
      [req.admin?.sub]
    );
    ok(res, {
      scanCount: parseInt(result.rows[0].scan_count, 10) || 0
    });
  } catch (error) {
    console.error("[MY_STATS_ERROR]", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── GET /api/scanner/offline-export ─────────────────────────────────────────
export const offlineExport = async (_req: Request, res: Response) => {
  try {
    const result = await db.query(
      `SELECT id, name, qr_token, status, created_at
       FROM users
       WHERE status IN ('selected', 'present')
         AND deleted_at IS NULL`
    );

    const mapped = result.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      qrToken: row.qr_token,
      status: row.status,
      updatedAt: row.created_at,
    }));

    return ok(res, mapped);
  } catch (error) {
    console.error("[OFFLINE_EXPORT_ERROR]", error);
    return fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── POST /api/scanner/offline-sync ──────────────────────────────────────────
export const offlineSync = async (req: Request, res: Response) => {
  const scans = req.body;
  if (!Array.isArray(scans)) {
    return fail(res, 400, "Body must be an array of offline scans");
  }

  const results = [];
  try {
    for (const scan of scans) {
      const { qrToken, scanTime, scannerUserId, scannerName } = scan;
      if (!qrToken) continue;

      // 1. Look up attendee by token
      const lookup = await db.query(
        `SELECT id, status, deleted_at FROM users WHERE qr_token = $1 LIMIT 1`,
        [qrToken]
      );

      if (lookup.rowCount === 0) {
        results.push({
          qrToken,
          success: false,
          status: "REJECTED",
          message: "Attendee not found",
        });
        continue;
      }

      const attendee = lookup.rows[0];

      // CASE 4: deleted_at IS NOT NULL -> reject
      if (attendee.deleted_at !== null) {
        results.push({
          qrToken,
          success: false,
          status: "REJECTED",
          message: "Attendee is deleted",
        });
        continue;
      }

      // CASE 3: status = waiting OR registration -> reject
      if (attendee.status === "waiting" || attendee.status === "registration") {
        results.push({
          qrToken,
          success: false,
          status: "REJECTED",
          message: `Attendee status '${attendee.status}' is not authorized`,
        });
        continue;
      }

      // CASE 2: status = present -> return DUPLICATE_ALREADY_SYNCED
      if (attendee.status === "present") {
        results.push({
          qrToken,
          success: true,
          status: "DUPLICATE_ALREADY_SYNCED",
          message: "Already marked present",
        });
        continue;
      }

      // CASE 1: status = selected -> mark present
      if (attendee.status === "selected") {
        await db.query(
          `UPDATE users
           SET status = 'present',
               scan_time = $2,
               scanned_by_user_id = $3,
               scanned_by_name = $4,
               scanned_at = NOW()
           WHERE id = $1`,
          [attendee.id, scanTime || new Date(), scannerUserId, scannerName]
        );

        results.push({
          qrToken,
          success: true,
          status: "SUCCESS",
          message: "Marked present",
        });
      }
    }

    return ok(res, results, "Sync completed successfully");
  } catch (error) {
    console.error("[OFFLINE_SYNC_ERROR]", error);
    return fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};
