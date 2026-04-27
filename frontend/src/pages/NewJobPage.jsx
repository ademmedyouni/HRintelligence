import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { jobsApi } from "../services/api.js";
import {
  ArrowLeft,
  Briefcase,
  Sliders,
  Sparkles,
  FileSearch,
  Target,
} from "lucide-react";
import toast from "react-hot-toast";

export default function NewJobPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [threshold, setThreshold] = useState(0.4);

  const createMutation = useMutation({
    mutationFn: jobsApi.create,
    onSuccess: (job) => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      toast.success("Job post created!");
      navigate(`/jobs/${job._id}`);
    },
    onError: () => toast.error("Failed to create job"),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }
    createMutation.mutate({ title: title.trim(), description: description.trim(), threshold });
  };

  const thresholdLabel =
    threshold >= 0.7 ? "Strict" : threshold >= 0.5 ? "Balanced" : "Wide net";
  const thresholdHint =
    threshold >= 0.7
      ? "Only top-matching CVs will be shortlisted."
      : threshold >= 0.5
      ? "Good balance between quality and volume."
      : "Useful when you want broader early-stage discovery.";

  return (
    <div className="animate-slide-up space-y-6">
      <section className="hero-panel">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="hero-kicker">
              <Sparkles size={12} />
              New screening session
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-slate-100 sm:text-4xl">
              Define the role you want the platform to filter for.
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-400 sm:text-base">
              A clear job description gives the scorer better semantic context and produces stronger interview questions later.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:w-[430px]">
            {[
              { label: "1. Define role", icon: Briefcase, text: "Title and hiring brief" },
              { label: "2. Score CVs", icon: FileSearch, text: "Semantic fit screening" },
              { label: "3. Rank talent", icon: Target, text: "Interview-backed shortlist" },
            ].map(({ label, icon: Icon, text }) => (
              <div key={label} className="soft-stat">
                <Icon size={14} className="mb-3 text-cyan-300" />
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
                <p className="mt-2 text-sm text-slate-300">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/jobs")} className="btn-ghost px-3">
          <ArrowLeft size={16} />
        </button>
        <div>
          <p className="section-heading">Create Role</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-slate-100">
            New Job Post
          </h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className="space-y-6">
          <div className="card p-6">
            <div className="mb-5 flex items-center gap-2">
              <Briefcase size={15} className="text-cyan-300" />
              <h2 className="font-semibold text-slate-200 text-sm">Role Definition</h2>
            </div>
            <div className="space-y-5">
              <div>
                <label className="label">Job Title *</label>
                <input
                  className="input"
                  placeholder="e.g. Senior Full Stack Engineer"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="label">Job Requirements *</label>
                <textarea
                  className="input resize-none"
                  rows={11}
                  placeholder="Describe the role, required skills, years of experience, stack, responsibilities, and any must-have qualifications."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Tip: include concrete technologies, domain knowledge, leadership level, and standout requirements for better CV scoring.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <div className="mb-5 flex items-center gap-2">
              <Sliders size={15} className="text-cyan-300" />
              <h2 className="font-semibold text-slate-200 text-sm">
                Filtering Threshold
              </h2>
            </div>
            <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-200">{thresholdLabel}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{thresholdHint}</p>
                </div>
                <p className="font-display text-3xl font-bold text-cyan-300">
                  {Math.round(threshold * 100)}%
                </p>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                className="mt-5 w-full accent-cyan-400"
              />
              <div className="mt-2 flex justify-between text-[11px] uppercase tracking-[0.16em] text-slate-600">
                <span>Exploratory</span>
                <span>Highly selective</span>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <p className="section-heading">What happens next</p>
            <div className="mt-4 space-y-3 text-sm text-slate-400">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3">
                Upload PDF CVs to this job session and score them against the role.
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3">
                Shortlisted candidates can move into AI-generated interview questions.
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3">
                Final rankings combine CV match quality with interview performance.
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate("/jobs")}
              className="btn-ghost flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="btn-primary flex-1"
            >
              {createMutation.isPending ? "Creating..." : "Create Session"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
