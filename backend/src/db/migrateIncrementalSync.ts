import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function migrate() {
  console.log("🏗️  Running incremental sync columns migration...\n");

  try {
    await db.connect();
    console.log("✅ Neon DB connected\n");

    const sql = `
      -- 1. Add checkpoint columns to admin_settings if they do not exist
      ALTER TABLE admin_settings ADD COLUMN IF NOT EXISTS google_last_processed_row INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE admin_settings ADD COLUMN IF NOT EXISTS google_last_processed_timestamp TIMESTAMPTZ NULL;
      ALTER TABLE admin_settings ADD COLUMN IF NOT EXISTS emergency_last_processed_row INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE admin_settings ADD COLUMN IF NOT EXISTS emergency_last_processed_timestamp TIMESTAMPTZ NULL;
    `;

    await db.query(sql);
    console.log("✅ Checkpoint columns applied successfully!\n");

    // Verify columns exist
    const verify = await db.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'admin_settings' 
        AND column_name IN (
          'google_last_processed_row', 
          'google_last_processed_timestamp', 
          'emergency_last_processed_row', 
          'emergency_last_processed_timestamp'
        )
      ORDER BY column_name
    `);

    console.log("📋 Verified checkpoint columns:");
    verify.rows.forEach((row) => {
      console.log(`   ✓ ${row.column_name}: ${row.data_type}`);
    });
    console.log(`\n✅ Columns confirmed.\n`);

  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

migrate();
