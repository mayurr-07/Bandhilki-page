import { Request, Response } from "express";
import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";
import { db } from "../db/index";

// ─── GET /api/attendance/export/pdf ────────────────────────────────────────────
export const exportAttendancePdf = async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Fetch only present users
    const result = await db.query(
      `SELECT id, name, email, mobile, city, gender, status, scan_time, scanned_by_name, scanned_at, qr_token 
       FROM users 
       WHERE status = 'present' AND deleted_at IS NULL
       ORDER BY scanned_at DESC`
    );
    const users = result.rows;

    const todayStr = new Date().toISOString().split("T")[0];
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="attendance-report-${todayStr}.pdf"`);

    const doc = new PDFDocument({ margin: 40, size: "A4", bufferPages: true });
    doc.pipe(res);

    // ─── Document Header ───
    // Top gold brand border line
    doc.fillColor("#D4AF37").rect(40, 40, 515, 4).fill();

    doc.fontSize(24).font("Helvetica-Bold").fillColor("#0f0f0f").text("BANDHILKI", 40, 60);
    doc.fontSize(10).font("Helvetica-Bold").fillColor("#D4AF37").text("PREMIUM CREATOR EVENT", 40, 88);

    doc.fontSize(13).font("Helvetica-Bold").fillColor("#333333").text("OFFICIAL ATTENDANCE REPORT", 40, 115);

    // Metadata
    const metaX = 40;
    const metaY = 140;
    doc.fontSize(9).font("Helvetica").fillColor("#555555");
    doc.text(`Event Date: May 27, 2026`, metaX, metaY);
    doc.text(`Venue: Bandhilki Event Arena, Pune`, metaX, metaY + 15);
    doc.text(`Generated At: ${new Date().toLocaleString()}`, metaX, metaY + 30);

    // Summary Card on right
    doc.rect(380, 60, 175, 110).stroke("#e5e7eb");
    doc.fillColor("#f9fafb").rect(381, 61, 173, 108).fill();
    doc.fontSize(9).font("Helvetica-Bold").fillColor("#4b5563").text("ATTENDANCE METRIC", 395, 75);
    doc.fontSize(28).font("Helvetica-Bold").fillColor("#D4AF37").text(`${users.length}`, 395, 92);
    doc.fontSize(8).font("Helvetica").fillColor("#9ca3af").text("Checked-In present attendees", 395, 128);
    doc.fontSize(8).font("Helvetica").fillColor("#9ca3af").text("Excludes pending invitations", 395, 140);

    // Horizontal separator
    doc.strokeColor("#e5e7eb").lineWidth(1).moveTo(40, 190).lineTo(555, 190).stroke();

    // Table Column Coordinates & Widths
    const cols = {
      sr: { x: 40, w: 30 },
      name: { x: 70, w: 90 },
      email: { x: 160, w: 110 },
      phone: { x: 270, w: 70 },
      time: { x: 340, w: 70 },
      scanner: { x: 410, w: 65 },
      id: { x: 475, w: 80 }
    };

    let y = 210;

    // Table Header drawing helper
    const drawTableHeader = (posY: number) => {
      doc.fillColor("#1f2937").rect(40, posY, 515, 22).fill();
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8);
      doc.text("Sr No.", cols.sr.x, posY + 7, { width: cols.sr.w });
      doc.text("Name", cols.name.x, posY + 7, { width: cols.name.w, ellipsis: true });
      doc.text("Email", cols.email.x, posY + 7, { width: cols.email.w, ellipsis: true });
      doc.text("Phone", cols.phone.x, posY + 7, { width: cols.phone.w, ellipsis: true });
      doc.text("Check-in Time", cols.time.x, posY + 7, { width: cols.time.w, ellipsis: true });
      doc.text("Scanner Name", cols.scanner.x, posY + 7, { width: cols.scanner.w, ellipsis: true });
      doc.text("Registration ID", cols.id.x, posY + 7, { width: cols.id.w, ellipsis: true });
      return posY + 22;
    };

    y = drawTableHeader(y);

    // Iterate through present users
    doc.font("Helvetica").fontSize(8).fillColor("#111111");

    for (let i = 0; i < users.length; i++) {
      const u = users[i];

      // Page overflow check (A4 height is ~841, standard printable margin is ~780)
      if (y > 750) {
        doc.addPage();
        y = 50;
        y = drawTableHeader(y);
        doc.font("Helvetica").fontSize(8).fillColor("#111111");
      }

      // Check-in Time conversion
      const checkinTime = u.scanned_at ? new Date(u.scanned_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";
      const shortId = u.id ? `${u.id.slice(0, 8)}...` : "—";

      // Background alternating row fill
      if (i % 2 === 1) {
        doc.fillColor("#f9fafb").rect(40, y, 515, 20).fill();
      }

      doc.fillColor("#111111");
      doc.text(`${i + 1}`, cols.sr.x, y + 6, { width: cols.sr.w });
      doc.text(u.name || "—", cols.name.x, y + 6, { width: cols.name.w, ellipsis: true });
      doc.text(u.email || "—", cols.email.x, y + 6, { width: cols.email.w, ellipsis: true });
      doc.text(u.mobile || "—", cols.phone.x, y + 6, { width: cols.phone.w, ellipsis: true });
      doc.text(checkinTime, cols.time.x, y + 6, { width: cols.time.w, ellipsis: true });
      doc.text(u.scanned_by_name || "—", cols.scanner.x, y + 6, { width: cols.scanner.w, ellipsis: true });
      doc.text(shortId, cols.id.x, y + 6, { width: cols.id.w, ellipsis: true });

      // Row separator line
      doc.strokeColor("#e5e7eb").lineWidth(0.5).moveTo(40, y + 20).lineTo(555, y + 20).stroke();

      y += 20;
    }

    // ─── Page Footers ───
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      
      // Footer border line
      doc.strokeColor("#e5e7eb").lineWidth(0.5).moveTo(40, doc.page.height - 40).lineTo(555, doc.page.height - 40).stroke();

      doc.fontSize(8).fillColor("#6b7280").font("Helvetica");
      doc.text(`Page ${i + 1} of ${range.count}`, 40, doc.page.height - 30, { align: "right", width: 515 });
      doc.text("Generated by Bandhilki • Present Attendance Report", 40, doc.page.height - 30, { align: "left", width: 515 });
    }

    doc.end();
  } catch (error) {
    console.error("exportAttendancePdf error:", error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Failed to generate attendance PDF report" });
    }
  }
};

// ─── GET /api/attendance/export/excel ──────────────────────────────────────────
export const exportAttendanceExcel = async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Fetch only present users
    const result = await db.query(
      `SELECT id, name, email, mobile, city, gender, age, state, pincode, time_preference, tshirt_size, status, scan_time, scanned_by_name, scanned_at, qr_token 
       FROM users 
       WHERE status = 'present' AND deleted_at IS NULL
       ORDER BY scanned_at DESC`
    );
    const users = result.rows;

    const todayStr = new Date().toISOString().split("T")[0];
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="attendance-report-${todayStr}.xlsx"`
    );

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Attendance List");

    // Define column headers
    worksheet.columns = [
      { header: "Name", key: "name", width: 25 },
      { header: "Email", key: "email", width: 30 },
      { header: "Phone", key: "phone", width: 15 },
      { header: "City", key: "city", width: 15 },
      { header: "Gender", key: "gender", width: 12 },
      { header: "Age", key: "age", width: 10 },
      { header: "State", key: "state", width: 15 },
      { header: "Pincode", key: "pincode", width: 12 },
      { header: "Time Preference", key: "timePreference", width: 20 },
      { header: "T-shirt Size", key: "tshirtSize", width: 15 },
      { header: "Registration Status", key: "status", width: 20 },
      { header: "Check-in Time", key: "checkInTime", width: 25 },
      { header: "Scanner Name", key: "scannerName", width: 20 },
      { header: "QR Token", key: "qrToken", width: 40 },
      { header: "Registration ID", key: "id", width: 40 }
    ];

    // Style the header row (deep charcoal fill, bold white text)
    const headerRow = worksheet.getRow(1);
    headerRow.height = 26;
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F2937" } // Deep dark gray (#1f2937)
      };
      cell.font = {
        name: "Segoe UI",
        bold: true,
        color: { argb: "FFFFFFFF" },
        size: 11
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: "left"
      };
    });

    // Populate rows
    for (const u of users) {
      const checkinTime = u.scanned_at ? new Date(u.scanned_at).toLocaleString() : "—";
      worksheet.addRow({
        name: u.name || "",
        email: u.email || "",
        phone: u.mobile || "",
        city: u.city || "",
        gender: u.gender || "",
        age: u.age || "",
        state: u.state || "",
        pincode: u.pincode || "",
        timePreference: u.time_preference || "",
        tshirtSize: u.tshirt_size || "",
        status: u.status || "",
        checkInTime: checkinTime,
        scannerName: u.scanned_by_name || "",
        qrToken: u.qr_token || "",
        id: u.id || ""
      });
    }

    // Apply auto column sizing & grid styling
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) {
        row.height = 20;
        row.eachCell((cell) => {
          cell.font = { name: "Segoe UI", size: 10 };
          cell.alignment = { vertical: "middle", horizontal: "left" };
          cell.border = {
            bottom: { style: "thin", color: { argb: "FFE5E7EB" } }
          };
        });
      }
    });

    // Write to stream
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("exportAttendanceExcel error:", error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Failed to generate Excel report" });
    }
  }
};
