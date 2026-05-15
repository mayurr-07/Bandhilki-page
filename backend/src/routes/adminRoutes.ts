import { Router } from "express";
import {
  listScanners,
  createScanner,
  updateScanner,
  resetScannerPassword,
  deleteScanner,
} from "../controllers/adminController";
import { requireRole } from "../middleware/authMiddleware";

const router = Router();

// All routes here require admin role
router.use(requireRole(["admin"]));

router.get("/scanners", listScanners);
router.post("/scanners", createScanner);
router.patch("/scanners/:id", updateScanner);
router.post("/scanners/:id/reset-password", resetScannerPassword);
router.delete("/scanners/:id", deleteScanner);

export default router;
