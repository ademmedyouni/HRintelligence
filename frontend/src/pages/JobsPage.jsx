import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { jobsApi } from "../services/api.js";
import { SkeletonCard } from "../components/Skeleton.jsx";
import {
  Briefcase,
  Plus,
  Trash2,
  ArrowRight,
  Users,
  CheckCircle2,
  Archive,
  Clock,
  Sparkles,
  Target,
  FileSearch,
} from "lucide-react";
import toast from "react-hot-toast";
import clsx from "clsx";

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function JobsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["jobs"],
    queryFn: jobsApi.getAll,
  });

  const deleteMutation = useMutation({
    mutationFn: jobsApi.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      toast.success("Job deleted");
    },
    onError: () => toast.error("Failed to delete job"),
  });

  const archiveMutation = useMutation({
    mutationFn: jobsApi.archive,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      toast.success("Job archived");
    },
  });

  const activeJobs = jobs.filter((j) => j.status === "active");
  const archivedJobs = jobs.filter((j) => j.status === "archived");
  const totalCVs = jobs.reduce((a, j) => a + (j.cvCount || 0), 0);
  const interviewedCount = jobs.reduce((a, j) => a + (j.interviewedCount || 0), 0);

  return (
    <div className="animate-fade-in space-y-8">
      <section className="hero-panel">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="hero-kicker">
              <Sparkles size={12} />
              Talent screening workspace
            </div>
            <h2 className="mt-4 font-display text-3xl font-bold text-slate-100 sm:text-4xl">
              Turn incoming CVs into a ranked shortlist.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
              Create roles, batch-score candidates, launch tailored interviews, and keep every hiring session in one place.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:w-[420px]">
            {[
              { label: "Open roles", value: activeJobs.length, icon: Briefcase, tone: "text-cyan-300" },
              { label: "CVs screened", value: totalCVs, icon: FileSearch, tone: "text-emerald-300" },
              { label: "Interviews done", value: interviewedCount, icon: CheckCircle2, tone: "text-amber-300" },
            ].map(({ label, value, icon: Icon, tone }) => (
              <div key={label} className="soft-stat">
                <Icon size={14} className={clsx("mb-3", tone)} />
                <p className="font-display text-2xl font-semibold text-slate-100">{value}</p>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="section-heading">Hiring Sessions</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-100">
            Job Posts
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Each role becomes its own screening pipeline with CV scoring and interview ranking.
          </p>
        </div>
        <button className="btn-primary" onClick={() => navigate("/jobs/new")}>
          <Plus size={16} />
          Create New Job
        </button>
      </div>

      {jobs.length > 0 && (
        <div className="data-grid">
          {[
            {
              label: "Total jobs",
              value: jobs.length,
              caption: "Active and archived sessions",
              icon: Briefcase,
              color: "text-indigo-300",
            },
            {
              label: "Candidates in pipeline",
              value: totalCVs,
              caption: "CVs stored across all sessions",
              icon: Users,
              color: "text-cyan-300",
            },
            {
              label: "Candidates interviewed",
              value: interviewedCount,
              caption: "Saved final interview results",
              icon: Target,
              color: "text-emerald-300",
            },
          ].map(({ label, value, caption, icon: Icon, color }) => (
            <div key={label} className="metric-card">
              <Icon size={18} className={color} />
              <p className="mt-5 font-display text-3xl font-bold text-slate-100">{value}</p>
              <p className="mt-1 text-sm font-medium text-slate-300">{label}</p>
              <p className="mt-2 text-xs leading-5 text-slate-500">{caption}</p>
            </div>
          ))}
        </div>
      )}

      {isLoading && (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!isLoading && jobs.length === 0 && (
        <div className="hero-panel text-center">
          <div className="relative z-10 mx-auto max-w-lg">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-white/[0.05]">
              <Briefcase size={28} className="text-slate-500" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-semibold text-slate-100">
              No hiring sessions yet
            </h2>
            <p className="mt-2 text-sm leading-7 text-slate-500">
              Start with one job description and this dashboard becomes your CV screening and interview hub.
            </p>
            <button className="btn-primary mx-auto mt-6 w-fit" onClick={() => navigate("/jobs/new")}>
              <Plus size={16} />
              Launch First Job
            </button>
          </div>
        </div>
      )}

      {activeJobs.length > 0 && (
        <section>
          <h2 className="section-heading mb-4">
            <Sparkles size={12} className="text-cyan-300" />
            Active Screening Sessions
          </h2>
          <div className="grid gap-3">
            {activeJobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                onOpen={() => navigate(`/jobs/${job._id}`)}
                onDelete={() => deleteMutation.mutate(job._id)}
                onArchive={() => archiveMutation.mutate(job._id)}
              />
            ))}
          </div>
        </section>
      )}

      {archivedJobs.length > 0 && (
        <section>
          <h2 className="section-heading mb-4">Archived Sessions</h2>
          <div className="grid gap-3 opacity-70">
            {archivedJobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                onOpen={() => navigate(`/jobs/${job._id}`)}
                onDelete={() => deleteMutation.mutate(job._id)}
                archived
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function JobCard({ job, onOpen, onDelete, onArchive, archived }) {
  return (
    <div className="card group p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div
          className={clsx(
            "flex h-12 w-12 items-center justify-center rounded-2xl shrink-0",
            archived
              ? "bg-white/[0.05] text-slate-500"
              : "bg-gradient-to-br from-indigo-500/25 to-cyan-400/20 text-cyan-300"
          )}
        >
          <Briefcase size={18} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-display text-xl font-semibold text-slate-100">
              {job.title}
            </h3>
            {archived && (
              <span className="badge-indigo text-xs">archived</span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="rounded-full border border-white/8 bg-white/[0.03] px-3 py-1">
              {(job.cvCount || 0)} CVs screened
            </span>
            <span className="rounded-full border border-white/8 bg-white/[0.03] px-3 py-1">
              {(job.interviewedCount || 0)} interviews completed
            </span>
            <span className="flex items-center gap-1">
              <Clock size={11} />
              Created {timeAgo(job.createdAt)}
            </span>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3 lg:w-[320px]">
          <div className="soft-stat">
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Threshold</p>
            <p className="mt-1 font-mono text-sm text-slate-200">{Math.round((job.threshold ?? 0) * 100)}%</p>
          </div>
          <div className="soft-stat">
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Status</p>
            <p className="mt-1 text-sm text-slate-200">{archived ? "Archived" : "Collecting"}</p>
          </div>
          <div className="soft-stat">
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Stage</p>
            <p className="mt-1 text-sm text-slate-200">
              {job.interviewedCount > 0 ? "Ranking" : job.cvCount > 0 ? "Screening" : "Setup"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <CheckCircle2 size={12} className="text-emerald-300" />
          {job.interviewedCount > 0
            ? "Interview data is available for ranking."
            : "Upload CVs to start scoring this role."}
        </div>

        <div className="flex flex-wrap gap-2 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
          {!archived && onArchive && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onArchive();
              }}
              className="btn-ghost text-xs"
              title="Archive"
            >
              <Archive size={14} />
              Archive
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="btn-danger text-xs"
            title="Delete"
          >
            <Trash2 size={14} />
            Delete
          </button>
          <button onClick={onOpen} className="btn-primary text-xs">
            Open Session
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
