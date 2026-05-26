import ExcelJS from "exceljs";
import { Readable } from "stream";

export async function fetchGoogleSheetCsv(url: string): Promise<any[]> {
  try {
    // Extract Spreadsheet ID from URL
    const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (!match || !match[1]) {
      throw new Error("Invalid Google Sheets URL. Please provide a valid URL.");
    }
    const sheetId = match[1];

    // Build the public CSV export URL
    const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;

    const response = await fetch(exportUrl);
    
    if (!response.ok) {
      if (response.status === 401 || response.status === 403 || response.status === 404) {
        throw new Error(
          "Unable to access sheet. Please ensure 'Anyone with link can view' is enabled."
        );
      }
      throw new Error(`Failed to fetch sheet (HTTP ${response.status})`);
    }

    const csvText = await response.text();
    
    if (csvText.includes("<html") || csvText.includes("<body")) {
      throw new Error("Received HTML instead of CSV. Ensure the sheet is public.");
    }

    // Parse CSV using exceljs which is already in dependencies
    const stream = Readable.from([csvText]);
    const workbook = new ExcelJS.Workbook();
    const worksheet = await workbook.csv.read(stream);

    const rows: any[] = [];
    let headers: string[] = [];

    worksheet.eachRow((row, rowNumber) => {
      const values = row.values as any[];
      // exceljs row.values starts at index 1
      const rowData = values.slice(1);
      
      if (rowNumber === 1) {
        headers = rowData.map((h) => String(h || "").trim());
      } else {
        const rowObj: any = {};
        headers.forEach((header, index) => {
          rowObj[header] = rowData[index] != null ? String(rowData[index]).trim() : "";
        });
        rows.push(rowObj);
      }
    });

    return rows;
  } catch (error: any) {
    throw new Error(error.message || "Failed to process Google Sheet");
  }
}
