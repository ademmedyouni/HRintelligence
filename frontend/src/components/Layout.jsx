import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { jobsApi } from "../services/api.js";
import {
  Brain,
  Briefcase,
  Plus,
  ChevronRight,
  Users,
  CheckCircle2,
  MessageSquare,
  Trophy,
  Sparkles,
} from "lucide-react";
import clsx from "clsx";

export default function Layout() {
  const navigate = useNavigate();
  const { data: jobs = [] } = useQuery({
    queryKey: ["jobs"],
    queryFn: jobsApi.getAll,
    refetchInterval: 10_000,
  });

  const activeJobs = jobs.filter((j) => j.status === "active");
  const totalCVs = jobs.reduce((acc, j) => acc + (j.cvCount || 0), 0);
  const interviewedCount = jobs.reduce((acc, j) => acc + (j.interviewedCount || 0), 0);

  return (
    <div className="dashboard-shell flex min-h-screen">
      <div className="app-orb app-orb-left" />
      <div className="app-orb app-orb-right" />

      <aside className="sidebar-shell hidden w-72 shrink-0 lg:flex lg:flex-col">
        <div className="border-b border-white/8 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 shadow-[0_14px_30px_rgba(79,70,229,0.35)]">
              <Brain size={18} className="text-white" />
            </div>
            <div>
              <p className="font-display text-base font-bold leading-tight text-slate-100">
                HRintelligence
              </p>
              <p className="font-mono text-xs text-slate-500">smart hiring intelligence</p>
            </div>
          </div>

          <div className="mt-6 rounded-[26px] border border-cyan-400/12 bg-cyan-400/6 p-4">
            <div className="scan-pill mb-3">
              <Sparkles size={12} />
              Screening pipeline online
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Screen faster, rank smarter
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Move candidates from CV parsing to structured interview ranking in one flow.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              {[
                { label: "CVs", value: totalCVs, icon: Briefcase },
                { label: "Interviews", value: interviewedCount, icon: MessageSquare },
                { label: "Ranked", value: interviewedCount, icon: Trophy },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="soft-stat">
                  <Icon size={13} className="mx-auto mb-1 text-cyan-300" />
                  <p className="font-display text-lg font-semibold text-slate-100">{value}</p>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5">
          <button
            onClick={() => navigate("/jobs/new")}
            className="btn-primary mb-4 w-full"
          >
            <Plus size={15} />
            New Job Post
          </button>

          <div className="section-heading px-3 pb-2">Workspace</div>
          <NavLink
            to="/jobs"
            end
            className={({ isActive }) =>
              clsx(
                "group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-all",
                isActive
                  ? "border border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
                  : "border border-transparent text-slate-400 hover:border-white/8 hover:bg-white/[0.04] hover:text-slate-100"
              )
            }
          >
            <Briefcase size={15} />
            All Jobs
            {jobs.length > 0 && (
              <span className="ml-auto rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                {jobs.length}
              </span>
            )}
            <ChevronRight size={13} className="opacity-0 transition-opacity group-hover:opacity-100" />
          </NavLink>

          {activeJobs.length > 0 && (
            <>
              <p className="px-3 pb-2 pt-6 text-xs font-medium uppercase tracking-[0.24em] text-slate-600">
                Active Roles
              </p>
              {activeJobs.slice(0, 8).map((job) => (
                <NavLink
                  key={job._id}
                  to={`/jobs/${job._id}`}
                  className={({ isActive }) =>
                    clsx(
                      "group flex items-center gap-2.5 rounded-2xl px-3 py-3 text-sm transition-all",
                      isActive
                        ? "border border-indigo-400/20 bg-indigo-500/10 text-indigo-300"
                        : "border border-transparent text-slate-400 hover:border-white/8 hover:bg-white/[0.04] hover:text-slate-100"
                    )
                  }
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.55)]" />
                  <span className="flex-1 truncate">{job.title}</span>
                  <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] text-slate-500">
                    {job.cvCount || 0}
                  </span>
                  <ChevronRight
                    size={13}
                    className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                  />
                </NavLink>
              ))}
            </>
          )}
        </nav>

        <div className="space-y-3 border-t border-white/8 px-5 py-5">
          <div className="section-heading">Pipeline Snapshot</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="soft-stat">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Users size={12} />
                  Total jobs
                </span>
                <span className="font-mono text-slate-200">{jobs.length}</span>
              </div>
            </div>
            <div className="soft-stat">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={12} />
                  Interviewed
                </span>
                <span className="font-mono text-slate-200">{interviewedCount}</span>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-3 py-3 text-xs leading-5 text-slate-500">
            Best flow: create role, upload CVs, shortlist by score, run interviews, then review rankings.
          </div>
        </div>
      </aside>

      <main className="min-h-screen flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between rounded-[28px] border border-white/8 bg-slate-950/45 px-5 py-4 backdrop-blur-xl">
            <div>
              <p className="hero-kicker">HRintelligence Platform</p>
              <h1 className="mt-3 font-display text-2xl font-semibold text-slate-100">
                Recruiter command center
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Review candidates, run AI-assisted interviews, and compare final fit scores.
              </p>
            </div>
            <div className="hidden gap-3 md:flex">
              <div className="soft-stat text-right">
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">Active jobs</p>
                <p className="font-display text-2xl font-semibold text-slate-100">{activeJobs.length}</p>
              </div>
              <div className="soft-stat text-right">
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">Scored CVs</p>
                <p className="font-display text-2xl font-semibold text-slate-100">{totalCVs}</p>
              </div>
            </div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
