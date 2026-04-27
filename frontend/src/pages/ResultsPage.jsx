import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { jobsApi, interviewsApi } from "../services/api.js";
import ScoreBar from "../components/ScoreBar.jsx";
import {
  ArrowLeft,
  Trophy,
  Medal,
  Users,
  Brain,
  TrendingUp,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import clsx from "clsx";

const MEDALS = ["#1", "#2", "#3"];

function recommendation(pct) {
  if (pct >= 70) {
    return {
      text: "Strongly recommend",
      color: "text-emerald-300",
      bg: "bg-emerald-400/8 border-emerald-400/18",
    };
  }
  if (pct >= 50) {
    return {
      text: "Review closely",
      color: "text-amber-300",
      bg: "bg-amber-300/8 border-amber-300/18",
    };
  }
  return {
    text: "Low fit signal",
    color: "text-rose-300",
    bg: "bg-rose-400/8 border-rose-400/18",
  };
}

export default function ResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: job } = useQuery({
    queryKey: ["job", id],
    queryFn: () => jobsApi.getById(id),
  });

  const { data: results = [], isLoading } = useQuery({
    queryKey: ["results", id],
    queryFn: () => interviewsApi.getResults(id),
  });

  const topScore = results[0]?.final_score ?? 0;
  const avgFinal = results.length
    ? results.reduce((a, r) => a + r.final_score, 0) / results.length
    : 0;

  return (
    <div className="animate-fade-in space-y-6">
      <section className="hero-panel">
        <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <button
              onClick={() => navigate(`/jobs/${id}`)}
              className="btn-ghost mb-4 w-fit px-3"
            >
              <ArrowLeft size={16} />
              Back to CV list
            </button>
            <div className="hero-kicker">
              <Sparkles size={12} />
              Final ranking board
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-slate-100">
              Candidate rankings for {job?.title}
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-400">
              Compare the strongest candidates using combined CV relevance and interview performance.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 xl:w-[430px]">
            {[
              { label: "Candidates", value: results.length, icon: Users, color: "text-cyan-300" },
              { label: "Top score", value: `${Math.round(topScore * 100)}%`, icon: Trophy, color: "text-amber-300" },
              { label: "Average", value: `${Math.round(avgFinal * 100)}%`, icon: TrendingUp, color: "text-emerald-300" },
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

      <div className="card p-4 flex items-center gap-3">
        <Brain size={15} className="shrink-0 text-cyan-300" />
        <p className="text-xs leading-6 text-slate-500">
          Final score blends <span className="text-cyan-300">40% CV match</span> with
          <span className="text-emerald-300"> 60% interview performance</span> so the shortlist reflects both relevance and response quality.
        </p>
      </div>

      {isLoading && (
        <div className="card p-8 text-center text-slate-500">Loading...</div>
      )}

      {!isLoading && results.length === 0 && (
        <div className="card p-12 text-center">
          <Medal size={40} className="mx-auto mb-4 text-slate-700" />
          <h2 className="font-display text-2xl font-semibold text-slate-100">
            No interviews completed yet
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-slate-500">
            Rankings will appear here after at least one candidate completes the interview stage.
          </p>
          <button
            className="btn-primary mx-auto mt-6 w-fit"
            onClick={() => navigate(`/jobs/${id}`)}
          >
            <ArrowLeft size={15} />
            Back to screening
          </button>
        </div>
      )}

      <div className="space-y-4">
        {results.map((r, idx) => {
          const pct = Math.round(r.final_score * 100);
          const rec = recommendation(pct);
          const isTop = idx === 0;

          return (
            <div
              key={r.name}
              className={clsx(
                "card animate-slide-up p-5 transition-all duration-200",
                isTop && "border-amber-300/20 bg-amber-300/6"
              )}
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                <div className="flex h-14 w-14 items-center justify-center rounded-[20px] border border-white/8 bg-white/[0.04] font-display text-xl font-bold text-slate-100">
                  {idx < 3 ? MEDALS[idx] : `#${idx + 1}`}
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="truncate font-display text-2xl font-semibold text-slate-100">
                      {r.name}
                    </h3>
                    <span
                      className={clsx(
                        "rounded-full border px-3 py-1 text-xs font-medium",
                        rec.bg,
                        rec.color
                      )}
                    >
                      {rec.text}
                    </span>
                    {isTop && (
                      <span className="badge-amber text-xs">
                        <CheckCircle2 size={11} />
                        Leading candidate
                      </span>
                    )}
                  </div>

                  <ScoreBar score={r.final_score} size="md" />

                  <div className="grid gap-3 md:grid-cols-3">
                    {[
                      { label: "CV Match", value: r.cv_score, color: "text-cyan-300" },
                      { label: "Interview", value: r.chatbot_score, color: "text-emerald-300" },
                      { label: "Final", value: r.final_score, color: "text-amber-300" },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="soft-stat text-center">
                        <p className={`font-display text-3xl font-bold ${color}`}>
                          {Math.round(value * 100)}%
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {results.length > 0 && (
        <button
          className="btn-ghost w-full"
          onClick={() => navigate(`/jobs/${id}`)}
        >
          <ArrowLeft size={15} />
          Back to CV List
        </button>
      )}
    </div>
  );
}
