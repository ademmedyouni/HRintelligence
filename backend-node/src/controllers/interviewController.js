import axios from "axios";
import Job from "../models/Job.js";

const AI_BASE = process.env.AI_SERVICE_URL || "http://localhost:8000";

export const generateQuestions = async (req, res) => {
  const { jobId } = req.params;
  const { cv_filename, n = 5 } = req.body;

  const job = await Job.findById(jobId).lean();
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });

  // job.cvCache keys are stored as sanitized internal keys (base64url).
  // Support both direct-key access (legacy) and lookup by entry.filename.
  let cvEntry;
  if (job.cvCache) {
    cvEntry = job.cvCache[cv_filename] || Object.values(job.cvCache).find((v) => v.filename === cv_filename);
  }
  if (!cvEntry) return res.status(404).json({ success: false, message: "CV not found" });

  const response = await axios.post(`${AI_BASE}/generate-questions`, {
    cv_text: cvEntry.text,
    job_description: job.description,
    n,
  });

  res.json({ success: true, data: { questions: response.data.questions } });
};

export const submitAnswers = async (req, res) => {
  const { jobId } = req.params;
  const { cv_filename, questions, answers, cv_score } = req.body;
  // answers: [ { question, answer } ]

  const job = await Job.findById(jobId);
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });

  // job.cvCache is a Mongoose Map keyed by sanitized keys; try direct get first,
  // then fall back to searching values by filename.
  let cvEntry = job.cvCache.get(cv_filename);
  if (!cvEntry) {
    for (const v of job.cvCache.values()) {
      if (v.filename === cv_filename) {
        cvEntry = v;
        break;
      }
    }
  }
  if (!cvEntry) return res.status(404).json({ success: false, message: "CV not found" });

  // Evaluate each answer via Python AI
  const evaluations = [];
  const answerScores = [];

  for (let i = 0; i < questions.length; i++) {
    const evalRes = await axios.post(`${AI_BASE}/evaluate-answer`, {
      question: questions[i],
      answer: answers[i],
      job_description: job.description,
    });
    evaluations.push(evalRes.data);
    answerScores.push(evalRes.data.score);
  }

  // Compute final score
  const finalRes = await axios.post(`${AI_BASE}/compute-final-score`, {
    cv_score,
    answer_scores: answerScores,
  });

  const finalScore = {
    name: cv_filename,
    cv_score: finalRes.data.cv_score,
    chatbot_score: finalRes.data.chatbot_score,
    final_score: finalRes.data.final_score,
    cv_weight: finalRes.data.cv_weight,
    chat_weight: finalRes.data.chat_weight,
    total_questions: finalRes.data.total_questions,
    completedAt: new Date(),
  };

  // Upsert finalScore in job (replace if already exists for this candidate)
  const existingIdx = job.finalScores.findIndex((s) => s.name === cv_filename);
  if (existingIdx >= 0) {
    job.finalScores[existingIdx] = finalScore;
  } else {
    job.finalScores.push(finalScore);
  }

  await job.save();

  res.json({
    success: true,
    data: {
      evaluations,
      finalScore,
      questions,
      answers,
    },
  });
};

export const getInterviewResults = async (req, res) => {
  const job = await Job.findById(req.params.jobId).lean();
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });

  const sorted = [...(job.finalScores || [])].sort((a, b) => b.final_score - a.final_score);
  res.json({ success: true, data: sorted });
};
