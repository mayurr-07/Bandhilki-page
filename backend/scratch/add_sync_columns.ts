import { db } from "../src/db";

async function migrate() {
  try {
    console.log("Adding organization and gender columns to users table...");
    
    await db.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS organization VARCHAR(255),
      ADD COLUMN IF NOT EXISTS gender VARCHAR(50);
    `);
    
    console.log("✅ Migration successful.");
  } catch (err) {
    console.error("❌ Migration failed:", err);
  } finally {
    await db.end();
  }
}

migrate();
