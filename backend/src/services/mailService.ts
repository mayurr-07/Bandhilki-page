import nodemailer, { type Transporter } from "nodemailer";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface InvitationEmailOptions {
  name: string;
  email: string;
  qrToken: string;
  qrImageBase64: string; // full data-URL: "data:image/png;base64,..."
  senderName?: string;
  replyToEmail?: string;
}

export interface TestEmailOptions {
  toEmail: string;
  senderName?: string;
  replyToEmail?: string;
}

// ─── Transporter factory (lazy singleton) ─────────────────────────────────────
let _transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (_transporter) return _transporter;

  console.log("[SMTP CONFIG]", {
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    userExists: !!process.env.EMAIL_USER,
    passExists: !!process.env.EMAIL_PASS,
  });

  const host = process.env.EMAIL_HOST || "smtp-relay.brevo.com";
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!user || !pass) {
    throw new Error(
      "Email not configured. Set EMAIL_USER, EMAIL_PASS in server/.env"
    );
  }

  _transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: false,

    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },

    family: 4,

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  } as any);

  // Add transporter.verify() at startup
  _transporter.verify((error, success) => {
    if (success) {
      console.log("✅ SMTP connected");
    } else {
      console.error("❌ SMTP connection failed");
      if (error) console.error("Error details:", error);
    }
  });

  return _transporter;
}

/**
 * Triggered at startup to verify SMTP connection.
 * Does not throw if config is missing, just logs a warning.
 */
export function initMailService(): void {
  try {
    getTransporter();
  } catch (error) {
    console.warn("⚠️ Mail service skipped:", (error as Error).message);
  }
}

// ─── Helper: strip data-URL prefix, return raw base64 ────────────────────────
function extractBase64(dataUrl: string): string {
  return dataUrl.replace(/^data:image\/\w+;base64,/, "");
}

// ─── HTML email template ──────────────────────────────────────────────────────
function buildInviteHtml(name: string, qrToken: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BANDHILKI – Event Invitation</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #0a0a0a;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    color: #e4e4e7;
    -webkit-font-smoothing: antialiased;
  }
  .wrapper {
    max-width: 560px;
    margin: 0 auto;
    background: #111111;
    border-radius: 24px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.07);
  }
  /* Header */
  .header {
    background: linear-gradient(135deg, #1a0a0a 0%, #0d0d0d 40%, #1a0520 100%);
    padding: 40px 40px 32px;
    text-align: center;
    border-bottom: 1px solid rgba(239,68,68,0.18);
    position: relative;
    overflow: hidden;
  }
  .header::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse at 50% -20%, rgba(239,68,68,0.12) 0%, transparent 60%);
    pointer-events: none;
  }
  .logo-text {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.35em;
    text-transform: uppercase;
    color: rgba(239,68,68,0.7);
    margin-bottom: 16px;
  }
  .header h1 {
    font-size: 32px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #ffffff;
    text-shadow: 0 0 40px rgba(239,68,68,0.3);
  }
  .header h1 span { color: #ef4444; }
  .header-sub {
    margin-top: 8px;
    font-size: 13px;
    color: rgba(255,255,255,0.38);
    letter-spacing: 0.04em;
  }
  /* Body */
  .body { padding: 36px 40px; }
  .greeting {
    font-size: 22px;
    font-weight: 700;
    color: #ffffff;
    margin-bottom: 12px;
  }
  .greeting span { color: #ef4444; }
  .body p {
    font-size: 14px;
    line-height: 1.7;
    color: #a1a1aa;
    margin-bottom: 12px;
  }
  /* QR block */
  .qr-block {
    margin: 28px 0;
    background: linear-gradient(135deg, #1a0a0a, #1a0520);
    border: 1px solid rgba(239,68,68,0.2);
    border-radius: 20px;
    padding: 28px 24px;
    text-align: center;
  }
  .qr-block img {
    width: 200px;
    height: 200px;
    border-radius: 12px;
    border: 2px solid rgba(255,255,255,0.08);
    display: block;
    margin: 0 auto 16px;
  }
  .qr-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: rgba(239,68,68,0.6);
    margin-bottom: 8px;
  }
  .qr-token {
    font-family: 'Courier New', Courier, monospace;
    font-size: 12px;
    color: rgba(255,255,255,0.5);
    word-break: break-all;
    background: rgba(255,255,255,0.04);
    border-radius: 10px;
    padding: 8px 12px;
    border: 1px solid rgba(255,255,255,0.06);
  }
  /* Instructions */
  .instructions {
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.07);
    border-radius: 16px;
    padding: 20px 24px;
    margin: 20px 0;
  }
  .instructions-title {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.3);
    margin-bottom: 14px;
  }
  .instruction-item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 10px;
  }
  .instruction-item:last-child { margin-bottom: 0; }
  .step-badge {
    min-width: 22px;
    height: 22px;
    border-radius: 50%;
    background: rgba(239,68,68,0.15);
    border: 1px solid rgba(239,68,68,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    font-weight: 700;
    color: #ef4444;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .instruction-item p {
    font-size: 13px;
    color: #a1a1aa;
    margin: 0;
    line-height: 1.5;
  }
  /* CTA Banner */
  .cta-banner {
    background: linear-gradient(135deg, rgba(239,68,68,0.12), rgba(217,70,239,0.08));
    border: 1px solid rgba(239,68,68,0.25);
    border-radius: 16px;
    padding: 18px 24px;
    text-align: center;
    margin: 20px 0 0;
  }
  .cta-banner p {
    font-size: 13px;
    font-weight: 600;
    color: rgba(255,255,255,0.85);
    margin: 0;
    letter-spacing: 0.01em;
  }
  .cta-banner span { color: #ef4444; }
  /* Footer */
  .footer {
    padding: 24px 40px;
    border-top: 1px solid rgba(255,255,255,0.06);
    text-align: center;
  }
  .footer p {
    font-size: 11px;
    color: rgba(255,255,255,0.22);
    line-height: 1.6;
    margin: 0;
  }
</style>
</head>
<body>
<div style="padding: 24px 16px; background: #0a0a0a;">
  <div class="wrapper">

    <!-- Header -->
    <div class="header">
      <p class="logo-text">Official Invitation</p>
      <h1>BANDH<span>I</span>LKI</h1>
      <p class="header-sub">Your BANDHILKI Event Entry Pass</p>
    </div>

    <!-- Body -->
    <div class="body">
      <p class="greeting">You're invited, <span>${name}</span>! 🎉</p>
      <p>
        We're thrilled to confirm your selection for the BANDHILKI event.
        Your exclusive QR code is attached below — this is your entry pass to the event.
      </p>
      <p>
        Please keep this email safe and present your QR code at the entry gate for verification.
      </p>

      <!-- QR Block -->
      <div class="qr-block">
        <p class="qr-label">Your Entry QR Code</p>
        <img
          src="cid:bandhilki-qr"
          alt="BANDHILKI QR"
          width="240"
          height="240"
          style="display:block;margin:0 auto;border-radius:16px;"
        />
        <p class="qr-label" style="margin-top: 12px;">Security Token</p>
        <div class="qr-token">${qrToken}</div>
      </div>

      <!-- Instructions -->
      <div class="instructions">
        <p class="instructions-title">Entry Instructions</p>
        <div class="instruction-item">
          <div class="step-badge">1</div>
          <p>Save this email or take a screenshot of your QR code.</p>
        </div>
        <div class="instruction-item">
          <div class="step-badge">2</div>
          <p>Arrive at the venue and proceed to the entry gate.</p>
        </div>
        <div class="instruction-item">
          <div class="step-badge">3</div>
          <p>Present your QR code to the BANDHILKI scanner operator.</p>
        </div>
        <div class="instruction-item">
          <div class="step-badge">4</div>
          <p>Your attendance will be marked instantly — no printed ticket needed.</p>
        </div>
      </div>

      <!-- CTA Banner -->
      <div class="cta-banner">
        <p>⚡ <span>Show this QR code at the entry gate</span> for instant verification.</p>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>
        This invitation was issued exclusively for <strong>${name}</strong>.<br/>
        Do not share your QR code — it is unique to your registration.<br/>
        © BANDHILKI Events. All rights reserved.
      </p>
    </div>

  </div>
</div>
</body>
</html>
`.trim();
}

// ─── Build plain-text fallback ────────────────────────────────────────────────
function buildInviteText(name: string, qrToken: string): string {
  return [
    "BANDHILKI – Official Event Invitation",
    "======================================",
    "",
    `Hello ${name},`,
    "",
    "You have been selected for the BANDHILKI event!",
    "Your exclusive QR entry token is:",
    "",
    qrToken,
    "",
    "Entry Instructions:",
    "1. Save this email or screenshot your QR code.",
    "2. Arrive at the venue and proceed to the entry gate.",
    "3. Present your QR code to the scanner operator.",
    "4. Your attendance is marked instantly — no printed ticket needed.",
    "",
    "IMPORTANT: Do not share your QR code. It is unique to your registration.",
    "",
    "© BANDHILKI Events",
  ].join("\n");
}

import PDFDocument from "pdfkit";

// ─── Build PDF buffer ─────────────────────────────────────────────────────────
function buildPdfAttachment(name: string, qrToken: string, qrBuffer: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: "A4" });
      const chunks: Buffer[] = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));

      doc.fontSize(24).font("Helvetica-Bold").text("BANDHILKI Entry Pass", { align: "center" });
      doc.moveDown(2);
      
      doc.fontSize(14).font("Helvetica").text(`Attendee: ${name}`, { align: "center" });
      doc.fontSize(10).fillColor("#555").text(`Token: ${qrToken}`, { align: "center" });
      doc.moveDown(2);

      // Center the QR code
      const qrSize = 250;
      const x = (doc.page.width - qrSize) / 2;
      doc.image(qrBuffer, x, doc.y, { width: qrSize, height: qrSize });
      doc.moveDown(15);
      
      doc.fontSize(12).fillColor("#000").text("Show this QR at entry.", { align: "center" });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

// ─── sendInvitationEmail ──────────────────────────────────────────────────────
export async function sendInvitationEmail(
  opts: InvitationEmailOptions
): Promise<void> {
  const {
    name,
    email,
    qrToken,
    qrImageBase64,
    senderName = process.env.EMAIL_FROM_NAME ?? "BANDHILKI Events",
    replyToEmail = process.env.EMAIL_REPLY_TO ?? process.env.EMAIL_USER ?? "",
  } = opts;

  const fromAddress = process.env.EMAIL_FROM ?? process.env.EMAIL_USER ?? "";
  const transport = getTransporter();

  // Strip data-URL prefix and convert to Buffer for binary-safe attachment
  const rawBase64 = extractBase64(qrImageBase64);
  const qrBuffer = Buffer.from(rawBase64, "base64");

  console.log("QR attachment size:", qrBuffer.length);

  const pdfBuffer = await buildPdfAttachment(name, qrToken, qrBuffer);

  const info = await transport.sendMail({
    from: `"${senderName}" <${fromAddress}>`,
    to: `"${name}" <${email}>`,
    replyTo: replyToEmail || undefined,
    subject: `🎉 Your BANDHILKI Invitation — ${name}`,
    text: buildInviteText(name, qrToken),
    html: buildInviteHtml(name, qrToken),
    attachments: [
      {
        filename: "qr.png",
        content: qrBuffer,
        cid: "bandhilki-qr", // Matches exactly with <img src="cid:bandhilki-qr">
      },
      {
        filename: `BANDHILKI_Pass_${name.replace(/\s+/g, "_")}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      }
    ],
  });

  console.log("Email Accepted:", info.accepted);
  console.log("Email Rejected:", info.rejected);
  console.log(`✅ Invitation email sent to ${email} (${name})`);
}

// ─── sendTestEmail ────────────────────────────────────────────────────────────
export async function sendTestEmail(opts: TestEmailOptions): Promise<void> {
  const {
    toEmail,
    senderName = process.env.EMAIL_FROM_NAME ?? "BANDHILKI Events",
    replyToEmail,
  } = opts;

  console.log(`⏳ Attempting to send test email to ${toEmail}...`);

  try {
    const fromAddress = process.env.EMAIL_FROM ?? process.env.EMAIL_USER ?? "";
    const transport = getTransporter();

    const info = await transport.sendMail({
      from: `"${senderName}" <${fromAddress}>`,
      to: toEmail,
      replyTo: replyToEmail || undefined,
      subject: "✅ BANDHILKI — SMTP Test Successful",
      text: [
        "BANDHILKI Email System — Test",
        "=================================",
        "",
        "If you received this message, your SMTP configuration is working correctly.",
        "",
        "Configuration:",
        `  Host : ${process.env.EMAIL_HOST ?? "not set"}`,
        `  Port : ${process.env.EMAIL_PORT ?? "not set"}`,
        `  User : ${process.env.EMAIL_USER ?? "not set"}`,
        "",
        "© BANDHILKI Events",
      ].join("\n"),
      html: `
        <div style="font-family:Inter,system-ui,sans-serif;max-width:480px;margin:0 auto;background:#111;border-radius:16px;padding:32px;color:#e4e4e7;">
          <p style="font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:rgba(239,68,68,0.7);margin-bottom:12px;">System Test</p>
          <h2 style="font-size:24px;font-weight:800;color:#fff;margin-bottom:8px;">SMTP Working ✅</h2>
          <p style="color:#a1a1aa;font-size:14px;line-height:1.7;">
            Your BANDHILKI email delivery system is configured correctly.
            Invitation emails with QR codes will be delivered to selected attendees.
          </p>
          <hr style="border:none;border-top:1px solid rgba(255,255,255,0.07);margin:20px 0;" />
          <p style="font-size:12px;color:rgba(255,255,255,0.25);">
            Host: ${process.env.EMAIL_HOST ?? "—"} &nbsp;|&nbsp;
            Port: ${process.env.EMAIL_PORT ?? "—"}
          </p>
        </div>
      `.trim(),
    });

    console.log(`✅ Test email sent to ${toEmail}`);
    console.log(`Message ID: ${info.messageId}`);
  } catch (error) {
    console.error(`❌ Failed to send test email to ${toEmail}`);
    console.error("Error details:", error);
    throw error;
  }
}

// ─── Graceful shutdown: drain pooled connections ──────────────────────────────
export function closeMailTransporter(): void {
  if (_transporter) {
    _transporter.close();
    _transporter = null;
  }
}
