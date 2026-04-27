import express from "express";
import multer from "multer";
import {
  uploadAndScoreCVs,
  removeCVFromJob,
  getCVsForJob,
} from "../controllers/cvController.js";

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") cb(null, true);
    else cb(new Error("Only PDF files are accepted"), false);
  },
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB per file
});

const router = express.Router();

router.get("/:jobId", getCVsForJob);
router.post("/:jobId/upload", upload.array("cvs", 50), uploadAndScoreCVs);
router.delete("/:jobId/:filename", removeCVFromJob);

export default router;
