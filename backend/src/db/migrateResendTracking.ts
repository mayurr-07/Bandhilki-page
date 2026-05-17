import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function migrate() {
  console.log("🏗️  Running resend invitation tracking migration...\n");

  try {
    await db.connect();
    console.log("✅ Neon DB connected\n");

    const sql = `
      -- Add email_sent_at to users
      ALTER TABLE users ADD COLUMN IF NOT EXISTS email_sent_at TIMESTAMPTZ;

      -- Add email_resent_at to users
      ALTER TABLE users ADD COLUMN IF NOT EXISTS email_resent_at TIMESTAMPTZ;

      -- Add resent_count to users
      ALTER TABLE users ADD COLUMN IF NOT EXISTS resent_count INTEGER NOT NULL DEFAULT 0;

      -- Backfill email_sent_at for already sent emails
      UPDATE users SET email_sent_at = NOW() WHERE email_sent = true AND email_sent_at IS NULL;
    `;

    await db.query(sql);
    console.log("✅ Resend invitation tracking columns applied successfully!\n");

  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

migrate();
