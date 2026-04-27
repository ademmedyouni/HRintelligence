import express from "express";
import {
  generateQuestions,
  submitAnswers,
  getInterviewResults,
} from "../controllers/interviewController.js";

const router = express.Router();

router.post("/:jobId/generate-questions", generateQuestions);
router.post("/:jobId/submit", submitAnswers);
router.get("/:jobId/results", getInterviewResults);

export default router;
