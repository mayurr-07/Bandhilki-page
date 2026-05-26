import { Router } from "express";
import {
  fetchGoogleSheet,
  importPreview,
  importSelected,
} from "../controllers/importController";

const router = Router();

router.post("/fetch-google-sheet", fetchGoogleSheet);
router.post("/import-preview", importPreview);
router.post("/import-selected", importSelected);

export default router;
