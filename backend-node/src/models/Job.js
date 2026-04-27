import mongoose from "mongoose";

const CVEntrySchema = new mongoose.Schema({
  filename: { type: String, required: true },
  text: { type: String, required: true },
  score: { type: Number, required: true },
  selected: { type: Boolean, default: false },
  addedAt: { type: Date, default: Date.now },
});

const FinalScoreSchema = new mongoose.Schema({
  name: String,
  cv_score: Number,
  chatbot_score: Number,
  final_score: Number,
  cv_weight: { type: Number, default: 0.4 },
  chat_weight: { type: Number, default: 0.6 },
  total_questions: Number,
  completedAt: { type: Date, default: Date.now },
});

const JobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    threshold: { type: Number, default: 0.4, min: 0, max: 1 },
    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active",
    },
    cvCache: { type: Map, of: CVEntrySchema, default: {} },
    finalScores: [FinalScoreSchema],
    createdBy: { type: String, default: "recruiter" },
  },
  { timestamps: true }
);

// Virtual: count of CVs
JobSchema.virtual("cvCount").get(function () {
  return this.cvCache.size;
});

// Virtual: count of interviewed
JobSchema.virtual("interviewedCount").get(function () {
  return this.finalScores.length;
});

export default mongoose.model("Job", JobSchema);
