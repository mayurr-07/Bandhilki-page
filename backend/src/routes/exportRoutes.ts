import { Router } from "express";
import { exportQrZip, exportQrPdf } from "../controllers/exportController";

const router = Router();

router.get("/qr-zip", exportQrZip);
router.get("/qr-pdf", exportQrPdf);

export default router;
