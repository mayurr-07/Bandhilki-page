import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function migrate() {
  console.log("🏗️  Running safe attendee extension columns alter migration...\n");

  try {
    await db.connect();
    console.log("✅ Neon DB connected\n");

    const sql = `
      -- Alter columns to requested sizes if they already exist
      ALTER TABLE users ALTER COLUMN pincode TYPE VARCHAR(20);
      ALTER TABLE users ALTER COLUMN time_preference TYPE VARCHAR(50);
      ALTER TABLE users ALTER COLUMN tshirt_size TYPE VARCHAR(10);
    `;

    await db.query(sql);
    console.log("✅ Columns altered successfully!\n");

    // Verify columns exist and check their type
    const verify = await db.query(`
      SELECT column_name, character_maximum_length, data_type
      FROM information_schema.columns 
      WHERE table_name = 'users' 
        AND column_name IN ('age', 'state', 'pincode', 'time_preference', 'tshirt_size')
      ORDER BY column_name
    `);

    console.log("📋 Verified column schema definitions:");
    verify.rows.forEach((row) => {
      console.log(`   ✓ ${row.column_name}: ${row.data_type} (length limit: ${row.character_maximum_length || 'N/A'})`);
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
