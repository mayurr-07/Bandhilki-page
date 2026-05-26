import { Request, Response } from "express";
import { db } from "../db/index";

export const getRegistrations = async (_req: Request, res: Response) => {
  try {
    const isAdmin = _req.admin?.role === "admin";
    const query = isAdmin 
      ? `SELECT * FROM users WHERE deleted_at IS NULL ORDER BY created_at DESC`
      : `SELECT * FROM users WHERE status = 'present' AND deleted_at IS NULL ORDER BY scan_time DESC`;

    const result = await db.query(query);

    console.log(`[REGISTRATIONS_FETCH] role: ${_req.admin?.role}, status: success, count: ${result.rowCount}`);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error("[REGISTRATIONS_FETCH] status: error", error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
