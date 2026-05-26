import { Request, Response } from "express";
import crypto from "crypto";
import { db } from "../db/index";
import { getOrCreateQrToken } from "../services/qrService";

// ─── Shared response helper ───────────────────────────────────────────────────
const ok = (res: Response, data?: unknown, message?: string) => {
  const body: Record<string, unknown> = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  return res.json(body);
};

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

// ─── PATCH /api/users/:id/select ─────────────────────────────────────────────
export const selectUser = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `UPDATE users
       SET status = 'selected', qr_generated = true
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING *`,
      [id]
    );
    if (result.rowCount === 0) return fail(res, 404, "User not found");
    ok(res, result.rows[0], "User marked as selected");
  } catch (error) {
    console.error("selectUser error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── PATCH /api/users/:id/waiting ────────────────────────────────────────────
export const waitingUser = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `UPDATE users
       SET status = 'waiting'
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING *`,
      [id]
    );
    if (result.rowCount === 0) return fail(res, 404, "User not found");
    ok(res, result.rows[0], "User moved to waiting list");
  } catch (error) {
    console.error("waitingUser error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── PATCH /api/users/:id/present ────────────────────────────────────────────
export const presentUser = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `UPDATE users
       SET status = 'present', 
           scan_time = NOW(),
           scanned_by_user_id = $2,
           scanned_by_name = $3,
           scanned_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING *`,
      [id, req.admin?.sub, req.admin?.name]
    );
    if (result.rowCount === 0) return fail(res, 404, "User not found");
    ok(res, result.rows[0], "User marked as present");
  } catch (error) {
    console.error("presentUser error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── DELETE /api/users/:id ───────────────────────────────────────────────────
export const deleteUser = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const check = await db.query(
      `SELECT id, status FROM users WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );
    if (check.rowCount === 0) return fail(res, 404, "User not found");

    const status = check.rows[0].status;
    if (status === "present") {
      return fail(res, 403, "Present attendees cannot be removed.");
    }

    await db.query(`UPDATE users SET deleted_at = NOW() WHERE id = $1`, [id]);
    ok(res, undefined, "User deleted successfully");
  } catch (error) {
    console.error("deleteUser error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── POST /api/users/:id/restore ─────────────────────────────────────────────
export const restoreUser = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `UPDATE users
       SET deleted_at = NULL
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    if (result.rowCount === 0) return fail(res, 404, "User not found");
    ok(res, result.rows[0], "User restored successfully");
  } catch (error) {
    console.error("restoreUser error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── POST /api/users/:id/generate-qr ─────────────────────────────────────────
import QRCode from "qrcode";

/** Generates a human-readable, cryptographically secure BANDHILKI token */
function generateToken(): string {
  const hex = crypto.randomBytes(4).toString("hex"); // 8 hex chars
  const alphanum = crypto.randomBytes(4).toString("base64url").slice(0, 6); // 6 url-safe chars
  return `BANDHILKI_${hex}_${alphanum}`;
}

/**
 * Exported so scannerController can reference it without circular deps.
 * Builds the signed QR payload, renders to PNG base64, and persists the token.
 */
export const generateQrWithImage = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const existing = await db.query(
      `SELECT id, qr_token FROM users WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );
    if (existing.rowCount === 0) return fail(res, 404, "User not found");

    const token = await getOrCreateQrToken(id as string);

    // JSON payload embedded in the QR code
    const qrPayload = JSON.stringify({
      type: "BANDHILKI_ENTRY",
      userId: id,
      token,
    });

    console.log(`[QR GENERATION] For user ${id}`);
    console.log(`[QR GENERATION] Token: ${token}`);

    // Render as base64 PNG — dark/light for premium look
    const qrImageBase64 = await QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: "H",
      type: "image/png",
      width: 512,
      margin: 2,
      color: {
        dark: "#0f0f0f",
        light: "#ffffff",
      },
    });

    const result = await db.query(
      `SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );

    ok(
      res,
      { qrToken: token, qrImageBase64, user: result.rows[0] },
      "QR code generated"
    );
  } catch (error) {
    console.error("generateQr error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

export const generateQr = generateQrWithImage;

// ─── POST /api/users/:id/send-email ──────────────────────────────────────────
import { sendInvitationEmail } from "../services/mailService";

export const sendEmail = async (req: Request, res: Response) => {
  const { id } = req.params;
  // Optional sender overrides forwarded from frontend Settings
  const { senderName, replyToEmail } = req.body as {
    senderName?: string;
    replyToEmail?: string;
  };

  try {
    // 1. Fetch full user record
    const check = await db.query('SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (check.rowCount === 0) return fail(res, 404, "User not found");

    const user = check.rows[0] as {
      id: string;
      name: string;
      email: string;
      qr_token: string | null;
      qr_generated: boolean;
      status: string;
    };

    // 2. Auto-generate QR token + image if missing
    const qrToken = await getOrCreateQrToken(user.id);
    let qrImageBase64: string;

    // Always regenerate the image so it is fresh
    const qrPayload = JSON.stringify({
      type: "BANDHILKI_ENTRY",
      userId: user.id,
      token: qrToken,
    });

    qrImageBase64 = await QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: "H",
      type: "image/png",
      width: 512,
      margin: 2,
      color: { dark: "#0f0f0f", light: "#ffffff" },
    });

    // 3. Send invitation email
    await sendInvitationEmail({
      name: user.name,
      email: user.email,
      qrToken,
      qrImageBase64,
      senderName,
      replyToEmail,
    });

    // 4. Mark email_sent = true and set email_sent_at timestamp
    const result = await db.query(
      `UPDATE users SET email_sent = true, email_sent_at = COALESCE(email_sent_at, NOW()) WHERE id = $1 RETURNING *`,
      [id]
    );

    ok(res, result.rows[0], `Invitation email sent to ${user.email}`);
  } catch (error) {
    console.error("sendEmail error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── POST /api/users/:id/resend-email ─────────────────────────────────────────
export const resendEmail = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { senderName, replyToEmail } = req.body as {
    senderName?: string;
    replyToEmail?: string;
  };

  try {
    // 1. Fetch full user record
    const check = await db.query('SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (check.rowCount === 0) return fail(res, 404, "User not found");

    const user = check.rows[0] as {
      id: string;
      name: string;
      email: string;
      qr_token: string | null;
      qr_generated: boolean;
      status: string;
    };

    // 2. Enforce QR token existence to reuse the exact same verification identity
    if (!user.qr_token) {
      return fail(res, 400, "No QR token exists for this registration. Send primary invitation first.");
    }
    const qrToken = user.qr_token;

    // 3. Always regenerate the QR code graphic with the exact same payload
    const qrPayload = JSON.stringify({
      type: "BANDHILKI_ENTRY",
      userId: user.id,
      token: qrToken,
    });

    const qrImageBase64 = await QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: "H",
      type: "image/png",
      width: 512,
      margin: 2,
      color: { dark: "#0f0f0f", light: "#ffffff" },
    });

    // 4. Send the same invitation email
    await sendInvitationEmail({
      name: user.name,
      email: user.email,
      qrToken,
      qrImageBase64,
      senderName,
      replyToEmail,
    });

    // 5. Update resend tracking fields: email_resent_at and increment resent_count
    const result = await db.query(
      `UPDATE users 
       SET email_resent_at = NOW(), 
           resent_count = COALESCE(resent_count, 0) + 1 
       WHERE id = $1 
       RETURNING *`,
      [id]
    );

    ok(res, result.rows[0], "Invitation resent successfully");
  } catch (error) {
    console.error("resendEmail error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

