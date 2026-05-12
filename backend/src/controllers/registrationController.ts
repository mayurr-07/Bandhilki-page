import { Request, Response } from "express";
import { db } from "../db/index";

export const getRegistrations = async (_req: Request, res: Response) => {
  try {
    const result = await db.query(`
      SELECT *
      FROM users
      ORDER BY created_at DESC;
    `);

    console.log(`📦 ${result.rowCount} registrations fetched`);

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching registrations:", error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
