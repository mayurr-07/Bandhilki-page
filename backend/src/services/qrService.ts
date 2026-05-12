import { db } from "../db";
import crypto from "crypto";

function generateToken(): string {
  const hex = crypto.randomBytes(4).toString("hex");
  const alphanum = crypto.randomBytes(4).toString("base64url").slice(0, 6);
  return `BANDHILKI_${hex}_${alphanum}`;
}

export async function getOrCreateQrToken(userId: string): Promise<string> {
  const user = await db.query(
    `SELECT qr_token FROM users WHERE id = $1`,
    [userId]
  );

  const existingToken = user.rows[0]?.qr_token;

  if (existingToken && typeof existingToken === "string" && existingToken.startsWith("BANDHILKI_")) {
    console.log(`[QR TOKEN] User ${userId}: ${existingToken} (Reused)`);
    return existingToken;
  }

  const newToken = generateToken();

  await db.query(
    `UPDATE users
     SET qr_token = $1,
         qr_generated = true
     WHERE id = $2`,
    [newToken, userId]
  );

  console.log(`[QR TOKEN] User ${userId}: ${newToken} (Generated)`);
  return newToken;
}
