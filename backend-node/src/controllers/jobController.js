import Job from "../models/Job.js";

export const getAllJobs = async (req, res) => {
  const jobs = await Job.find().sort({ createdAt: -1 }).lean();
  // Add computed fields
  const enriched = jobs.map((j) => ({
    ...j,
    cvCount: Object.keys(j.cvCache || {}).length,
    interviewedCount: (j.finalScores || []).length,
  }));
  res.json({ success: true, data: enriched });
};

export const getJobById = async (req, res) => {
  const job = await Job.findById(req.params.id).lean();
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });

  // Convert Map to plain object for JSON
  const cvCache = {};
  for (const v of Object.values(job.cvCache || {})) {
    cvCache[v.filename] = v;
  }
  res.json({ success: true, data: { ...job, cvCache } });
};

export const createJob = async (req, res) => {
  const { title, description, threshold } = req.body;
  if (!title || !description)
    return res.status(400).json({ success: false, message: "title and description are required" });

  const job = await Job.create({ title, description, threshold: threshold ?? 0.4 });
  res.status(201).json({ success: true, data: job });
};

export const updateJob = async (req, res) => {
  const { title, description, threshold } = req.body;
  const job = await Job.findByIdAndUpdate(
    req.params.id,
    { title, description, threshold },
    { new: true, runValidators: true }
  );
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });
  res.json({ success: true, data: job });
};

export const deleteJob = async (req, res) => {
  const job = await Job.findByIdAndDelete(req.params.id);
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });
  res.json({ success: true, message: "Job deleted successfully" });
};

export const archiveJob = async (req, res) => {
  const job = await Job.findByIdAndUpdate(
    req.params.id,
    { status: "archived" },
    { new: true }
  );
  if (!job) return res.status(404).json({ success: false, message: "Job not found" });
  res.json({ success: true, data: job });
};
