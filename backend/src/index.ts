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