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
      is_active     BOOLEAN NOT NULL DEFAULT true,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_admins_email ON admins (email);
  `);

  console.log("✅ Table ready.");

  const defaultAdmins = [
    { name: "Abhi", email: "abhi.b@bandhilki.in", password: "Abhi.b@bandhilki01", role: "admin" },
    { name: "Omi", email: "omi@bandhilki.in", password: "Omi@bandhilki02", role: "admin" },
    { name: "Omkar", email: "omkar.l@bandhilki.in", password: "Omkar.l@bandhilki03", role: "admin" },
    { name: "PM Production", email: "pm.production@bandhilki.in", password: "Pm.production@bandhilki04", role: "admin" },
  ];

  // Legacy mappings to preserve User IDs when migrating from old email formats
  const legacyMappings: Record<string, string> = {
    "admin@example.com": "abhi.b@bandhilki.in",
    "admin@bandhilki.com": "omi@bandhilki.in",
  };

  for (const [oldEmail, newEmail] of Object.entries(legacyMappings)) {
    const existing = await db.query("SELECT id FROM admins WHERE email = $1", [oldEmail]);
    if (existing.rowCount && existing.rowCount > 0) {
      await db.query("UPDATE admins SET email = $1 WHERE email = $2", [newEmail, oldEmail]);
      console.log(`🔄 Migrated admin email: ${oldEmail} → ${newEmail}`);
    }
  }

  for (const admin of defaultAdmins) {
    const hash = await hashPassword(admin.password);
    const result = await db.query(
      `INSERT INTO admins (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, true)
       ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, role = EXCLUDED.role, is_active = true
       RETURNING id, name, email, role`,
      [admin.name, admin.email, hash, admin.role]
    );
    console.log(`✅ Admin seeded/updated: ${admin.email} (${admin.name})`);
  }

  await db.end();
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
