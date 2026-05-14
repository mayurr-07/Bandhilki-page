import { db } from "../src/db";

async function migrate() {
  try {
    console.log("Adding 'source' column to users table...");
    await db.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS source VARCHAR(50) DEFAULT 'direct';
    `);
    console.log("✅ Migration successful.");
  } catch (err) {
    console.error("❌ Migration failed:", err);
  } finally {
    await db.end();
  }
}

migrate();
