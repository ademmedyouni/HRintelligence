import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import "express-async-errors";

import { connectDB } from "./config/db.js";
import jobRoutes from "./routes/jobs.js";
import cvRoutes from "./routes/cvs.js";
import interviewRoutes from "./routes/interviews.js";
import { errorHandler } from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3000" }));
app.use(express.json({ limit: "50mb" }));

// Routes
app.use("/api/jobs", jobRoutes);
app.use("/api/cvs", cvRoutes);
app.use("/api/interviews", interviewRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "HRintelligence Node API" });
});

// Error handler (must be last)
app.use(errorHandler);

// Start
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Node API running on http://localhost:${PORT}`);
  });
});
