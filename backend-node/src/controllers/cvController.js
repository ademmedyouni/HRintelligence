import axios from "axios";
import FormData from "form-data";
import Job from "../models/Job.js";

function makeSafeKey(filename) {
  // base64url: replace +/ with -_ and strip padding
  return Buffer.from(filename).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const AI_BASE = process.env.AI_SERVICE_URL || "http://localhost:8000";

async function parseCVViaPython(fileBuffer, filename) {
  const form = new FormData();
  form.append("file", fileBuffer, {
    filename: filename,
    contentType: "application/pdf",
    knownLength: fileBuffer.length,
  });

  try {
    const res = await axios.post(`${AI_BASE}/parse-cv`, form, {
      headers: { ...form.getHeaders() },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      timeout: 60000,
    });
    if (!res.data || !res.data.text) throw new Error("Empty response from AI service");
    return res.data.text;
  } catch (err) {
    const detail = err.response?.data?.detail || err.message;
    throw new Error(`Parse failed for "${filename}": ${detail}`);
  }
}

async function scoreCVViaPython(cvText, jobDescription) {
  try {
    const res = await axios.post(
      `${AI_BASE}/score-cv`,
      { cv_text: cvText, job_description: jobDescription },
      { timeout: 60000 }
    );
    return res.data.score;
  } catch (err) {
    const detail = err.response?.data?.detail || err.message;
    throw new Error(`Scoring failed: ${detail}`);
  }
}

export const getCVsForJob = async (req, res) => {
  const job = await Job.findById(req.params.jobId).lean();
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });

  const cvCache = {};
  for (const v of Object.values(job.cvCache || {})) {
    // use the original filename as the key in the response
    cvCache[v.filename] = v;
  }
  res.json({ success: true, data: cvCache });
};

export const uploadAndScoreCVs = async (req, res) => {
  const { jobId } = req.params;
  const job = await Job.findById(jobId);
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });

  if (!req.files || req.files.length === 0)
    return res.status(400).json({ success: false, message: "No files uploaded" });

  const results = [];
  const errors = [];

  for (const file of req.files) {
    const filename = file.originalname;
    const key = makeSafeKey(filename);

    if (job.cvCache.has(key)) {
      const entry = job.cvCache.get(key);
      results.push({ filename, status: "cached", score: entry.score });
      continue;
    }

    try {
      console.log(`[CV] Parsing: ${filename} (${file.size} bytes)`);
      const text = await parseCVViaPython(file.buffer, filename);
      console.log(`[CV] Parsed OK: ${filename} — ${text.length} chars`);

      const score = await scoreCVViaPython(text, job.description);
      console.log(`[CV] Scored: ${filename} — ${score}`);

      job.cvCache.set(key, {
        filename,
        text,
        score,
        selected: score >= job.threshold,
        addedAt: new Date(),
      });
      results.push({ filename, status: "scored", score });
    } catch (err) {
      console.error(`[CV] Error on ${filename}:`, err.message);
      errors.push({ filename, error: err.message });
    }
  }

  await job.save();

  const cvCache = {};
  for (const v of job.cvCache.values()) {
    cvCache[v.filename] = v;
  }

  res.json({
    success: true,
    data: { results, errors, cvCache, totalCVs: job.cvCache.size },
  });
};

export const removeCVFromJob = async (req, res) => {
  const { jobId, filename } = req.params;
  const job = await Job.findById(jobId);
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });

  const decodedFilename = decodeURIComponent(filename);
  const key = makeSafeKey(decodedFilename);
  if (!job.cvCache.has(key))
    return res.status(404).json({ success: false, message: "CV not found in job" });

  job.cvCache.delete(key);
  await job.save();
  res.json({ success: true, message: `${decodedFilename} removed` });
};
