import { Request, Response } from "express";
import crypto from "crypto";
import QRCode from "qrcode";
import { db } from "../db/index";
import { sendInvitationEmail } from "../services/mailService";

// ─── Shared response helpers ──────────────────────────────────────────────────
const ok = (res: Response, data?: unknown, message?: string) => {
  const body: Record<string, unknown> = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  return res.json(body);
};

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

// ─── Shared helpers ───────────────────────────────────────────────────────────
// Helper removed in favor of qrService

interface UserRow {
  id: string;
  name: string;
  email: string;
  status: string;
  qr_token: string | null;
  qr_generated: boolean;
  email_sent: boolean;
}

import { getOrCreateQrToken } from "../services/qrService";

async function generateQrForUser(user: UserRow) {
  const token = await getOrCreateQrToken(user.id);

  const qrPayload = JSON.stringify({
    type: "BANDHILKI_ENTRY",
    userId: user.id,
    token,
  });
  const qrImageBase64 = await QRCode.toDataURL(qrPayload, {
    errorCorrectionLevel: "H",
    type: "image/png",
    width: 512,
    margin: 2,
    color: { dark: "#0f0f0f", light: "#ffffff" },
  });
  
  return { token, qrImageBase64 };
}

// ─── POST /api/users/bulk-generate-qr ─────────────────────────────────────────
export const bulkGenerateQr = async (req: Request, res: Response): Promise<void> => {
  const { userIds } = req.body as { userIds?: string[] };

  if (!Array.isArray(userIds) || userIds.length === 0) {
    fail(res, 400, "userIds array is required");
    return;
  }

  try {
    // Fetch all users in one query
    const result = await db.query<UserRow>(
      `SELECT id, name, email, status, qr_token, qr_generated, email_sent
       FROM users
       WHERE id = ANY($1::uuid[]) AND deleted_at IS NULL`,
      [userIds]
    );

    const usersMap = new Map(result.rows.map((r) => [r.id, r]));

    let processed = 0;
    let skipped = 0;

    // Process sequentially to avoid overwhelming QR rendering
    for (const uid of userIds) {
      const user = usersMap.get(uid);
      if (!user) {
        skipped++;
        continue;
      }
      // Only process selected users who don't already have QR
      if (user.status !== "selected") {
        skipped++;
        continue;
      }
      if (user.qr_generated) {
        skipped++;
        continue;
      }
      await generateQrForUser(user);
      processed++;
    }

    ok(res, { processed, skipped }, `Bulk QR generation complete`);
  } catch (error) {
    console.error("bulkGenerateQr error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── POST /api/users/bulk-send-email ──────────────────────────────────────────
export const bulkSendEmail = async (req: Request, res: Response): Promise<void> => {
  const { userIds, senderName, replyToEmail } = req.body as {
    userIds?: string[];
    senderName?: string;
    replyToEmail?: string;
  };

  if (!Array.isArray(userIds) || userIds.length === 0) {
    fail(res, 400, "userIds array is required");
    return;
  }

  try {
    // Fetch all users in one query
    const result = await db.query<UserRow>(
      `SELECT id, name, email, status, qr_token, qr_generated, email_sent
       FROM users
       WHERE id = ANY($1::uuid[]) AND deleted_at IS NULL`,
      [userIds]
    );

    const usersMap = new Map(result.rows.map((r) => [r.id, r]));

    // Separate eligible from skipped
    const eligible: UserRow[] = [];
    let skipped = 0;

    for (const uid of userIds) {
      const user = usersMap.get(uid);
      if (!user || user.status !== "selected" || user.email_sent) {
        skipped++;
        continue;
      }
      eligible.push(user);
    }

    let sent = 0;
    let failed = 0;

    // Process in batches of 10 with concurrency control
    const BATCH_SIZE = 10;

    for (let i = 0; i < eligible.length; i += BATCH_SIZE) {
      const batch = eligible.slice(i, i + BATCH_SIZE);

      const results = await Promise.allSettled(
        batch.map(async (user) => {
          // 1. Auto-generate QR if missing
          const { token, qrImageBase64 } = await generateQrForUser(user);

          // 2. Send email
          await sendInvitationEmail({
            name: user.name,
            email: user.email,
            qrToken: token,
            qrImageBase64,
            senderName,
            replyToEmail,
          });

          // 3. Mark email_sent = true
          await db.query(
            `UPDATE users SET email_sent = true WHERE id = $1`,
            [user.id]
          );
        })
      );

      for (const r of results) {
        if (r.status === "fulfilled") {
          sent++;
        } else {
          failed++;
          console.error("Bulk email failed for user:", r.reason);
        }
      }

      // Delay between batches to avoid SMTP throttling (300ms per batch)
      if (i + BATCH_SIZE < eligible.length) {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }

    ok(
      res,
      { sent, failed, skipped },
      failed > 0
        ? `${sent} emails sent, ${failed} failed`
        : `${sent} emails sent successfully`
    );
  } catch (error) {
    console.error("bulkSendEmail error:", error);
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};
