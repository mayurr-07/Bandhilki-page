import { Request, Response } from "express";
import crypto from "crypto";
import QRCode from "qrcode";
import archiver from "archiver";
import PDFDocument from "pdfkit";
import { db } from "../db/index";

import { getOrCreateQrToken } from "../services/qrService";

async function getQrBuffer(user: any) {
  const token = await getOrCreateQrToken(user.id);
  const qrPayload = JSON.stringify({
    type: "BANDHILKI_ENTRY",
    userId: user.id,
    token,
  });
  const buffer = await QRCode.toBuffer(qrPayload, {
    errorCorrectionLevel: "H",
    type: "png",
    width: 512,
    margin: 2,
    color: { dark: "#0f0f0f", light: "#ffffff" },
  });
  return { token, buffer };
}

// ─── GET /api/export/qr-zip ───────────────────────────────────────────────────
export const exportQrZip = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT id, name, email, status, qr_token FROM users WHERE status = 'selected' AND deleted_at IS NULL`
    );
    const users = result.rows;

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", 'attachment; filename="bandhilki-selected-qrs.zip"');

    const archive = archiver("zip", { zlib: { level: 9 } });
    archive.pipe(res);

    for (const user of users) {
      const { buffer } = await getQrBuffer(user);
      const safeName = user.name.replace(/[^a-z0-9]/gi, "_");
      archive.append(buffer, { name: `${safeName}_${user.id.slice(0, 4)}.png` });
    }

    await archive.finalize();
  } catch (error) {
    console.error("exportQrZip error:", error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Failed to generate ZIP export" });
    }
  }
};

// ─── GET /api/export/qr-pdf ───────────────────────────────────────────────────
export const exportQrPdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await db.query(
      `SELECT id, name, email, city, status, qr_token, tshirt_size, time_preference FROM users WHERE status = 'selected' AND deleted_at IS NULL`
    );
    const users = result.rows;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="bandhilki-qrs.pdf"');

    const doc = new PDFDocument({ margin: 40, size: "A4" });
    doc.pipe(res);

    const docWidth = doc.page.width;
    const margin = 40;
    const contentWidth = docWidth - margin * 2;
    const colWidth = contentWidth / 2;
    const rowHeight = 220; // Enough height for QR + text
    const maxRows = Math.floor((doc.page.height - margin * 2) / rowHeight);

    let row = 0;
    let col = 0;

    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      const { token, buffer } = await getQrBuffer(user);

      if (row >= maxRows) {
        doc.addPage();
        row = 0;
        col = 0;
      }

      const x = margin + col * colWidth;
      const y = margin + row * rowHeight;

      // Draw Attendee Block
      doc.rect(x + 5, y + 5, colWidth - 10, rowHeight - 10).stroke("#dddddd");

      // QR Image (100x100)
      doc.image(buffer, x + 15, y + 15, { width: 100 });

      // Attendee Info
      const textX = x + 125;
      const textY = y + 25;
      doc.fontSize(14).font("Helvetica-Bold").text(user.name, textX, textY, { width: colWidth - 140, ellipsis: true });
      doc.fontSize(10).font("Helvetica").fillColor("#555555").text(user.email || "No Email", textX, textY + 20, { width: colWidth - 140, ellipsis: true });
      doc.fontSize(10).text(user.city || "No City", textX, textY + 35, { width: colWidth - 140, ellipsis: true });
      
      let extraInfo = "";
      if (user.tshirt_size) extraInfo += `T-Shirt: ${user.tshirt_size}  `;
      if (user.time_preference) extraInfo += `Pref: ${user.time_preference}`;
      if (extraInfo) doc.fontSize(9).fillColor("#888888").text(extraInfo, textX, textY + 50, { width: colWidth - 140, ellipsis: true });

      doc.fontSize(8).fillColor("#000000").text(`Token: ${token}`, x + 15, y + 125);

      col++;
      if (col >= 2) {
        col = 0;
        row++;
      }
    }

    doc.end();
  } catch (error) {
    console.error("exportQrPdf error:", error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Failed to generate PDF export" });
    }
  }
};
