import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function migrate() {
  console.log("🏗️  Running soft delete database migration...\n");

  try {
    await db.connect();
    console.log("✅ Neon DB connected\n");

    const sql = `
      -- 1. Add deleted_at column if not exists
      ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

      -- 2. Create index on deleted_at to optimize global filter performance
      CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users(deleted_at);
    `;

    await db.query(sql);
    console.log("✅ Soft delete column and index applied successfully!\n");

    // Verify index and column exist
    const verifyCols = await db.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'deleted_at'
    `);
    console.log(`Column deleted_at exists: ${(verifyCols.rowCount ?? 0) > 0 ? "YES" : "NO"}`);

    const verifyIdx = await db.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'users' AND indexname = 'idx_users_deleted_at'
    `);
    console.log(`Index idx_users_deleted_at exists: ${(verifyIdx.rowCount ?? 0) > 0 ? "YES" : "NO"}`);

  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

migrate();
