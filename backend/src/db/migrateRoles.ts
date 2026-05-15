import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function migrate() {
  console.log("🏗️  Running role system migration...\n");

  try {
    await db.connect();
    console.log("✅ Neon DB connected\n");

    const sql = `
      -- Add is_active to admins
      ALTER TABLE admins ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

      -- Add scan attribution to users
      ALTER TABLE users ADD COLUMN IF NOT EXISTS scanned_by_user_id UUID;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS scanned_by_name TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS scanned_at TIMESTAMPTZ;

      -- Sync scanned_at with existing scan_time
      UPDATE users SET scanned_at = scan_time WHERE scan_time IS NOT NULL AND scanned_at IS NULL;
    `;

    await db.query(sql);
    console.log("✅ Migration applied successfully!\n");

  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

migrate();
