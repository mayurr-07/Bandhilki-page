import { Router, Request, Response } from "express";
import { sendTestEmail } from "../services/mailService";

const router = Router();

// ─── POST /api/email/test ─────────────────────────────────────────────────────
// Used by Settings page "Send Test Email" button.
router.post("/test", async (req: Request, res: Response) => {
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
  } catch (err) {
    console.error("Test email error:", err);
    res.status(500).json({
      success: false,
      message:
        err instanceof Error
          ? err.message
          : "Failed to send test email — check EMAIL_* env variables",
    });
  }
});

export default router;
