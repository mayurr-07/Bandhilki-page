import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { db } from "../db/index";

const JWT_SECRET  = process.env.JWT_SECRET ?? "bandhilki_dev_secret";
const JWT_EXPIRES = "7d";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface AdminRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  created_at: string;
}

export interface AdminPublic {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface LoginResult {
  token: string;
  admin: AdminPublic;
}

// ─── Find admin by email ──────────────────────────────────────────────────────
export async function findAdminByEmail(email: string): Promise<AdminRow | null> {
  const result = await db.query<AdminRow>(
    `SELECT id, name, email, password_hash, role, created_at
     FROM admins WHERE email = $1 LIMIT 1`,
    [email.toLowerCase().trim()]
  );
  return result.rows[0] ?? null;
}

// ─── Verify password ──────────────────────────────────────────────────────────
export async function verifyPassword(
  plaintext: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plaintext, hash);
}

// ─── Sign JWT ─────────────────────────────────────────────────────────────────
export function signToken(admin: AdminPublic): string {
  const opts: SignOptions = { expiresIn: JWT_EXPIRES };
  return jwt.sign(
    { sub: admin.id, email: admin.email, role: admin.role },
    JWT_SECRET,
    opts
  );
}

// ─── Verify JWT ───────────────────────────────────────────────────────────────
export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

// ─── Get admin by ID (for /me route) ─────────────────────────────────────────
export async function findAdminById(id: string): Promise<AdminPublic | null> {
  const result = await db.query<AdminRow>(
    `SELECT id, name, email, role FROM admins WHERE id = $1 LIMIT 1`,
    [id]
  );
  if (!result.rows[0]) return null;
  const { id: rid, name, email, role } = result.rows[0];
  return { id: rid, name, email, role };
}

// ─── Hash a password (used by seed script) ───────────────────────────────────
export async function hashPassword(plaintext: string): Promise<string> {
  return bcrypt.hash(plaintext, 12);
}

// ─── Login — single entry point ───────────────────────────────────────────────
export async function loginAdmin(
  email: string,
  password: string
): Promise<LoginResult | null> {
  const admin = await findAdminByEmail(email);
  if (!admin) return null;

  const valid = await verifyPassword(password, admin.password_hash);
  if (!valid) return null;

  const pub: AdminPublic = {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
  };

  return { token: signToken(pub), admin: pub };
}
