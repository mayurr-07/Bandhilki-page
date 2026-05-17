/**
 * Creates the admins table and seeds one default admin.
 * Run: npm run seed:admin
 *
 * Safe to run multiple times — uses INSERT ... ON CONFLICT DO NOTHING.
 */
import dotenv from "dotenv";
dotenv.config();

import { db } from "./index";
import { hashPassword } from "../services/authService";

async function seedAdmin() {
  console.log("⏳ Creating admins table (if not exists)...");

  await db.query(`
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    CREATE TABLE IF NOT EXISTS admins (
      id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      name          TEXT NOT NULL,
      email         TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'admin',
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_admins_email ON admins (email);
  `);

  console.log("✅ Table ready.");

  const email    = "admin@bandhilki.com";
  const password = "Mayur@880";
  const name     = "BANDHILKI Admin";

  const hash = await hashPassword(password);

  const result = await db.query(
    `INSERT INTO admins (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE
     SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, role = EXCLUDED.role
     RETURNING id, name, email, role`,
    [name, email, hash]
  );

  console.log(`✅ Admin seeded/updated: ${email} with password: ${password}`);

  await db.end();
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
