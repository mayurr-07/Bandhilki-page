import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function migrate() {
  console.log("🏗️  Running attendee fields migration...\n");

  try {
    await db.connect();
    console.log("✅ Neon DB connected\n");

    const sql = `
      -- ═══════════════════════════════════════════════════════════════
      -- BANDHILKI — Attendee Profile Extension Migration
      -- Safe: ADD COLUMN IF NOT EXISTS (idempotent, re-runnable)
      -- Existing columns NOT touched: name, mobile, email, city, gender, address
      -- ═══════════════════════════════════════════════════════════════

      -- Extended attendee attributes
      ALTER TABLE users ADD COLUMN IF NOT EXISTS age INTEGER;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS state VARCHAR(100);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS pincode VARCHAR(10);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS time_preference VARCHAR(100);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS tshirt_size VARCHAR(20);

      -- Import tracking metadata
      ALTER TABLE users ADD COLUMN IF NOT EXISTS import_source VARCHAR(50);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS imported_at TIMESTAMPTZ;
    `;

    await db.query(sql);
    console.log("✅ Attendee profile extension columns applied successfully!\n");

    // Verify columns exist
    const verify = await db.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
        AND column_name IN ('age', 'state', 'pincode', 'time_preference', 'tshirt_size', 'import_source', 'imported_at')
      ORDER BY column_name
    `);

    console.log("📋 Verified columns:");
    verify.rows.forEach((row) => {
      console.log(`   ✓ ${row.column_name}`);
    });
    console.log(`\n✅ ${verify.rowCount} / 7 columns confirmed.\n`);

  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

migrate();
