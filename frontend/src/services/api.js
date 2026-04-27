import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 120_000,
});

// ── Jobs ──────────────────────────────────────────────────────────────────────
export const jobsApi = {
  getAll: () => api.get("/jobs").then((r) => r.data.data),
  getById: (id) => api.get(`/jobs/${id}`).then((r) => r.data.data),
  create: (body) => api.post("/jobs", body).then((r) => r.data.data),
  update: (id, body) => api.put(`/jobs/${id}`, body).then((r) => r.data.data),
  delete: (id) => api.delete(`/jobs/${id}`).then((r) => r.data),
  archive: (id) => api.patch(`/jobs/${id}/archive`).then((r) => r.data.data),
};

// ── CVs ───────────────────────────────────────────────────────────────────────
export const cvsApi = {
  getForJob: (jobId) => api.get(`/cvs/${jobId}`).then((r) => r.data.data),

  uploadAndScore: (jobId, files, onProgress) => {
    const form = new FormData();
    files.forEach((f) => form.append("cvs", f));
    return api
      .post(`/cvs/${jobId}/upload`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
        },
      })
      .then((r) => r.data.data);
  },

  remove: (jobId, filename) =>
    api.delete(`/cvs/${jobId}/${encodeURIComponent(filename)}`).then((r) => r.data),
};

// ── Interviews ────────────────────────────────────────────────────────────────
export const interviewsApi = {
  generateQuestions: (jobId, cv_filename, n = 5) =>
    api
      .post(`/interviews/${jobId}/generate-questions`, { cv_filename, n })
      .then((r) => r.data.data.questions),

  submitAnswers: (jobId, payload) =>
    api.post(`/interviews/${jobId}/submit`, payload).then((r) => r.data.data),

  getResults: (jobId) =>
    api.get(`/interviews/${jobId}/results`).then((r) => r.data.data),
};
