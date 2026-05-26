import { Router } from "express";
import {
  selectUser,
  waitingUser,
  presentUser,
  deleteUser,
  restoreUser,
  generateQr,
  sendEmail,
  resendEmail,
} from "../controllers/userController";
import {
  bulkGenerateQr,
  bulkSendEmail,
} from "../controllers/bulkController";

const router = Router();

// Bulk routes MUST be before :id routes (Express param matching order)
router.post("/bulk-generate-qr", bulkGenerateQr);
router.post("/bulk-send-email",  bulkSendEmail);

router.patch("/:id/select", selectUser);
router.patch("/:id/waiting", waitingUser);
router.patch("/:id/present", presentUser);
router.delete("/:id", deleteUser);
router.post("/:id/restore", restoreUser);
router.post("/:id/generate-qr", generateQr);
router.post("/:id/send-email", sendEmail);
router.post("/:id/resend-email", resendEmail);

export default router;
