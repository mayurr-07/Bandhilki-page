import { Router } from "express";
import { exportAttendancePdf, exportAttendanceExcel } from "../controllers/attendanceController";

const router = Router();

router.get("/export/pdf", exportAttendancePdf);
router.get("/export/excel", exportAttendanceExcel);

export default router;
