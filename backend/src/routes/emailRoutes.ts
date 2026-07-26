import dotenv from "dotenv";
import path from "path";
import { Router, Request, Response } from "express";
import { sendTestEmail } from "../services/mailService";

const router = Router();

// ─── POST /api/email/test ─────────────────────────────────────────────────────
// Used by Settings page "Send Test Email" button.
router.post("/test", async (req: Request, res: Response) => {
  // Always force reload .env to ensure running long-lived processes pick up updated environment variables
  dotenv.config({ path: path.resolve(__dirname, "../../.env"), override: true });
  const {
    email,
    senderName,
    replyToEmail,
  } = req.body as {
    email?: string;
    senderName?: string;
    replyToEmail?: string;
  };

  if (!email || typeof email !== "string" || !email.includes("@")) {
    res.status(400).json({ success: false, message: "Valid email address required" });
    return;
  }

  try {
    await sendTestEmail({ toEmail: email, senderName, replyToEmail });
    res.json({ success: true, message: `Test email sent to ${email}` });
  } catch (err: any) {
    const brevoMsg = err.response?.data?.message || err.body?.message || (err instanceof Error ? err.message : "Failed to send test email");
    console.error("[EMAIL_ROUTE] Test email error:", brevoMsg);
    res.status(500).json({
      success: false,
      message: brevoMsg,
    });
  }
});

export default router;
