import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import registrationRoutes from "./routes/registrationRoutes";
import userRoutes from "./routes/userRoutes";
import scannerRoutes from "./routes/scannerRoutes";
import emailRoutes from "./routes/emailRoutes";
import authRoutes from "./routes/authRoutes";
import exportRoutes from "./routes/exportRoutes";
import syncRoutes from "./routes/syncRoutes";
import { requireAuth } from "./middleware/authMiddleware";
import { closeMailTransporter, initMailService } from "./services/mailService";

initMailService();


// ─── Environment Validation ──────────────────────────────────────────────────
const requiredVars = ["DATABASE_URL", "JWT_SECRET"];
requiredVars.forEach((v) => {
  if (!process.env[v]) {
    console.error(`❌ Missing ${v}`);
    process.exit(1);
  }
});

// ─── Google Sync Environment Diagnostics ────────────────────────────────────
console.log("[GOOGLE_ENV_CHECK]");
const googleVars = {
  SHEET_ID: "GOOGLE_SHEET_ID",
  SERVICE_ACCOUNT: "GOOGLE_SERVICE_ACCOUNT_EMAIL",
  PRIVATE_KEY: "GOOGLE_PRIVATE_KEY",
  SHEET_NAME: "GOOGLE_SHEET_NAME",
};

let googleSyncMissing = false;
Object.entries(googleVars).forEach(([label, envKey]) => {
  const isPresent = !!process.env[envKey];
  console.log(`${label}: ${isPresent ? "present" : "missing"}`);
  if (!isPresent && envKey !== "GOOGLE_SHEET_NAME") googleSyncMissing = true;
});

if (googleSyncMissing) {
  console.warn("⚠️  WARNING: Google Sync credentials incomplete. Sync service may fail.\n");
} else {
  console.log("✅ Google Sync config verified.\n");
}

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: "5mb" })); // Allow base64 QR payloads

app.get("/", (_req, res) => {
  res.send("BANDHILKI API running");
});

// ─── Public routes ────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/registrations", registrationRoutes);

// ─── Protected routes (JWT required) ─────────────────────────────────────────
app.use(requireAuth);

app.use("/api/users",         userRoutes);
app.use("/api/scanner",       scannerRoutes);
app.use("/api/email",         emailRoutes);
app.use("/api/export",        exportRoutes);
app.use("/api/sync",          syncRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

// Graceful shutdown
process.on("SIGTERM", closeMailTransporter);
process.on("SIGINT",  closeMailTransporter);