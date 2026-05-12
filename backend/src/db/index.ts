import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

export const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },

  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  keepAlive: true,
});

db.on("connect", () => {
  console.log("✅ Neon DB connected");
});

db.on("error", (err) => {
  console.error("❌ PostgreSQL Pool Error:", err);
});