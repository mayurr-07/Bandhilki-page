import { Pool } from "pg";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function runSchema() {
  console.log("🏗️  Running schema migration...\n");

  try {
    await db.connect();
    console.log("✅ Neon DB connected\n");

    const schemaPath = path.join(__dirname, "schema.sql");
    const sql = fs.readFileSync(schemaPath, "utf-8");

    await db.query(sql);
    console.log("✅ Schema applied successfully!\n");

    // Verify table exists
    const tableCheck = await db.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'users'
      ORDER BY ordinal_position;
    `);
    console.log("📋 Users table columns:");
    for (const col of tableCheck.rows) {
      console.log(`   ${col.column_name} (${col.data_type})`);
    }

    console.log("\n✅ Schema migration complete!");
  } catch (error) {
    console.error("❌ Schema migration failed:", error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

runSchema();
