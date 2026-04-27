import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jobsApi, cvsApi, interviewsApi } from "../services/api.js";
import CVDropzone from "../components/CVDropzone.jsx";
import ScoreBar from "../components/ScoreBar.jsx";
import { SkeletonCard } from "../components/Skeleton.jsx";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Upload,
  MessageSquare,
  Trash2,
  Trophy,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Sliders,
  Sparkles,
  FileSearch,
  Target,
} from "lucide-react";
import clsx from "clsx";

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [threshold, setThreshold] = useState(null);
  const [expandedCV, setExpandedCV] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  const { data: job, isLoading } = useQuery({
    queryKey: ["job", id],
    queryFn: () => jobsApi.getById(id),
  });

  const { data: results } = useQuery({
    queryKey: ["results", id],
    queryFn: () => interviewsApi.getResults(id),
  });

  const deleteCVMutation = useMutation({
    mutationFn: ({ filename }) => cvsApi.remove(id, filename),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["job", id] });
      toast.success("CV removed");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="card p-8 text-center text-slate-500">
        Job not found.
      </div>
    );
  }

  const activeThreshold = threshold ?? job.threshold;
  const cvList = Object.entries(job.cvCache || {}).map(([k, v]) => ({
    ...v,
    filename: k,
    selected: v.score >= activeThreshold,
  }));

  cvList.sort((a, b) => b.score - a.score);

  const selected = cvList.filter((c) => c.selected);
  const rejected = cvList.filter((c) => !c.selected);
  const interviewedNames = new Set((results || []).map((r) => r.name));

  const handleUpload = async () => {
    if (!files.length) return;
    setUploading(true);
    try {
      const data = await cvsApi.uploadAndScore(id, files);
      qc.invalidateQueries({ queryKey: ["job", id] });
      setFiles([]);
      toast.success(
        `${data.results.filter((r) => r.status === "scored").length} CV(s) scored!`
      );
      if (data.errors.length > 0) {
        data.errors.forEach((e) =>
          toast.error(`${e.filename}: ${e.error}`, { duration: 6000 })
        );
      }
    } catch (e) {
      toast.error(
        e.response?.data?.message ||
          e.message ||
          "Upload failed. Is the Python AI service running on port 8000?",
        { duration: 6000 }
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <section className="hero-panel">
        <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <button onClick={() => navigate("/jobs")} className="btn-ghost mb-4 w-fit px-3">
              <ArrowLeft size={16} />
              Back to jobs
            </button>
            <div className="hero-kicker">
              <Sparkles size={12} />
              Active screening session
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-slate-100 sm:text-4xl">
              {job.title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
              Score incoming CVs, review extracted candidate text, and move strong matches into interviews and rankings.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 xl:w-[560px]">
            {[
              { label: "CVs loaded", value: cvList.length, icon: FileSearch, color: "text-cyan-300" },
              { label: "Selected", value: selected.length, icon: CheckCircle2, color: "text-emerald-300" },
              { label: "Interviewed", value: interviewedNames.size, icon: MessageSquare, color: "text-amber-300" },
              { label: "Threshold", value: `${Math.round(activeThreshold * 100)}%`, icon: Target, color: "text-indigo-300" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="soft-stat">
                <Icon size={14} className={color} />
                <p className="mt-4 font-display text-2xl font-semibold text-slate-100">{value}</p>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <button
              onClick={() => setShowSettings((s) => !s)}
              className="flex w-full items-center justify-between px-5 py-4 text-sm text-slate-400 transition-colors hover:text-slate-200"
            >
              <span className="flex items-center gap-2">
                <Sliders size={14} className="text-cyan-300" />
                Live shortlist threshold
                <span className="font-mono font-semibold text-slate-200">
                  {Math.round(activeThreshold * 100)}%
                </span>
              </span>
              {showSettings ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showSettings && (
              <div className="border-t border-white/8 px-5 pb-5">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={activeThreshold}
                  onChange={(e) => setThreshold(parseFloat(e.target.value))}
                  className="mt-5 w-full accent-cyan-400"
                />
                <div className="mt-2 flex justify-between text-[11px] uppercase tracking-[0.18em] text-slate-600">
                  <span>Wider shortlist</span>
                  <span>Tighter shortlist</span>
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  This changes the current view only. It does not overwrite the saved job threshold.
                </p>
              </div>
            )}
          </div>

          <div className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
              <Upload size={15} className="text-cyan-300" />
              Upload and score CVs
            </h2>
            <CVDropzone files={files} setFiles={setFiles} disabled={uploading} />
            {files.length > 0 && (
              <button
                className="btn-primary mt-4 w-full"
                onClick={handleUpload}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Scoring {files.length} CV{files.length !== 1 ? "s" : ""}...
                  </>
                ) : (
                  <>
                    <Upload size={15} />
                    Score {files.length} CV{files.length !== 1 ? "s" : ""}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="section-heading">Session Snapshot</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-slate-100">
                Screening overview
              </h2>
            </div>
            {results && results.length > 0 && (
              <button
                className="btn-primary"
                onClick={() => navigate(`/jobs/${id}/results`)}
              >
                <Trophy size={15} />
                View Rankings
              </button>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="soft-stat">
              <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Ready to interview</p>
              <p className="mt-2 font-display text-3xl font-semibold text-emerald-300">{selected.length}</p>
              <p className="mt-1 text-xs text-slate-500">Candidates above the live threshold</p>
            </div>
            <div className="soft-stat">
              <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Below threshold</p>
              <p className="mt-2 font-display text-3xl font-semibold text-rose-300">{rejected.length}</p>
              <p className="mt-1 text-xs text-slate-500">Review or keep for later</p>
            </div>
            <div className="soft-stat">
              <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Interview completed</p>
              <p className="mt-2 font-display text-3xl font-semibold text-amber-300">{interviewedNames.size}</p>
              <p className="mt-1 text-xs text-slate-500">Saved in final rankings</p>
            </div>
          </div>

          <div className="mt-5 rounded-[24px] border border-white/8 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Role brief</p>
            <p className="mt-3 line-clamp-6 whitespace-pre-wrap text-sm leading-7 text-slate-400">
              {job.description}
            </p>
          </div>
        </div>
      </div>

      {cvList.length > 0 && (
        <div className="space-y-6">
          <section>
            <h2 className="section-heading mb-3">
              <CheckCircle2 size={12} className="text-emerald-300" />
              Selected for interview
            </h2>
            <div className="space-y-3">
              {selected.length === 0 && (
                <p className="card py-6 text-center text-sm text-slate-600">
                  No CVs meet the threshold yet. Lower the slider if you want a wider shortlist.
                </p>
              )}
              {selected.map((cv) => (
                <CVCard
                  key={cv.filename}
                  cv={cv}
                  interviewed={interviewedNames.has(cv.filename)}
                  expanded={expandedCV === cv.filename}
                  onToggle={() =>
                    setExpandedCV((p) => (p === cv.filename ? null : cv.filename))
                  }
                  onInterview={() =>
                    navigate(`/jobs/${id}/interview/${encodeURIComponent(cv.filename)}`)
                  }
                  onDelete={() => deleteCVMutation.mutate({ filename: cv.filename })}
                  variant="selected"
                />
              ))}
            </div>
          </section>

          {rejected.length > 0 && (
            <section>
              <h2 className="section-heading mb-3">
                <XCircle size={12} className="text-rose-300" />
                Below threshold
              </h2>
              <div className="space-y-3 opacity-80">
                {rejected.map((cv) => (
                  <CVCard
                    key={cv.filename}
                    cv={cv}
                    expanded={expandedCV === cv.filename}
                    onToggle={() =>
                      setExpandedCV((p) => (p === cv.filename ? null : cv.filename))
                    }
                    onDelete={() => deleteCVMutation.mutate({ filename: cv.filename })}
                    variant="rejected"
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function CVCard({
  cv,
  variant,
  interviewed,
  expanded,
  onToggle,
  onInterview,
  onDelete,
}) {
  const isSelected = variant === "selected";

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center" onClick={onToggle}>
        <div
          className={clsx(
            "mt-1 h-3 w-3 shrink-0 rounded-full",
            isSelected
              ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.55)]"
              : "bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.45)]"
          )}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-medium text-slate-100">{cv.filename}</p>
            {interviewed && (
              <span className="badge-green text-xs">
                <CheckCircle2 size={11} />
                interviewed
              </span>
            )}
          </div>
          <div className="mt-3 flex items-center gap-4">
            <div className="w-full max-w-sm">
              <ScoreBar score={cv.score} size="sm" />
            </div>
            <p className="text-xs font-mono text-slate-500">{Math.round(cv.score * 100)}%</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {isSelected && !interviewed && onInterview && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onInterview();
              }}
              className="btn-primary text-xs"
            >
              <MessageSquare size={12} />
              Interview
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="btn-danger text-xs"
          >
            <Trash2 size={13} />
            Remove
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-white/8 px-4 py-4">
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
            <p className="mb-2 text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Extracted CV preview
            </p>
            <p className="whitespace-pre-wrap text-xs leading-6 text-slate-400">
              {cv.text?.slice(0, 1000)}
              {cv.text?.length > 1000 ? "..." : ""}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
