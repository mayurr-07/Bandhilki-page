import { Request, Response } from "express";
import { db } from "../db/index";
import { hashPassword } from "../services/authService";

const ok = (res: Response, data?: unknown, message?: string) => {
  const body: Record<string, unknown> = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  return res.json(body);
};

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

// ─── GET /api/admin/scanners ──────────────────────────────────────────────────
export const listScanners = async (_req: Request, res: Response) => {
  try {
    const result = await db.query(`
      SELECT 
        a.id, 
        a.name, 
        a.email, 
        a.role, 
        a.is_active, 
        a.created_at,
        (SELECT COUNT(*) FROM users u WHERE u.scanned_by_user_id = a.id AND u.deleted_at IS NULL) as scan_count
      FROM admins a
      WHERE a.role = 'scanner'
      ORDER BY a.created_at DESC
    `);
    ok(res, result.rows);
  } catch (error) {
    fail(res, 500, error instanceof Error ? error.message : "Unknown error");
  }
};

// ─── POST /api/admin/scanners ─────────────────────────────────────────────────
export const createScanner = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return fail(res, 400, "Name, email, and password are required");
  }

  try {
    const passwordHash = await hashPassword(password);
    const result = await db.query(
      `INSERT INTO admins (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'scanner', true)
       RETURNING id, name, email, role, is_active, created_at`,
      [name, email.toLowerCase().trim(), passwordHash]
    );
    ok(res, result.rows[0], "Scanner account created");
  } catch (error: any) {
    if (error.code === '23505') {
      return fail(res, 400, "Email already exists");
    }
    fail(res, 500, error.message);
  }
};

// ─── PATCH /api/admin/scanners/:id ────────────────────────────────────────────
export const updateScanner = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, email, is_active } = req.body;

  try {
    const result = await db.query(
      `UPDATE admins
       SET name = COALESCE($1, name),
           email = COALESCE($2, email),
           is_active = COALESCE($3, is_active)
       WHERE id = $4 AND role = 'scanner'
       RETURNING id, name, email, role, is_active, created_at`,
      [name, email?.toLowerCase().trim(), is_active, id]
    );

    if (result.rowCount === 0) return fail(res, 404, "Scanner not found");
    ok(res, result.rows[0], "Scanner updated");
  } catch (error: any) {
    fail(res, 500, error.message);
  }
};

// ─── POST /api/admin/scanners/:id/reset-password ──────────────────────────────
export const resetScannerPassword = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { password } = req.body;

  if (!password || password.length < 6) {
    return fail(res, 400, "Password required (min 6 chars)");
  }

  try {
    const passwordHash = await hashPassword(password);
    const result = await db.query(
      `UPDATE admins
       SET password_hash = $1
       WHERE id = $2 AND role = 'scanner'
       RETURNING id`,
      [passwordHash, id]
    );

    if (result.rowCount === 0) return fail(res, 404, "Scanner not found");
    ok(res, undefined, "Password reset successful");
  } catch (error: any) {
    fail(res, 500, error.message);
  }
};

// ─── DELETE /api/admin/scanners/:id ───────────────────────────────────────────
export const deleteScanner = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const result = await db.query(
      `DELETE FROM admins WHERE id = $1 AND role = 'scanner' RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) return fail(res, 404, "Scanner not found");
    ok(res, undefined, "Scanner deleted successfully");
  } catch (error: any) {
    fail(res, 500, error.message);
  }
};
