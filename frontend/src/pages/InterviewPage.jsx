import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jobsApi, interviewsApi } from "../services/api.js";
import ScoreBar from "../components/ScoreBar.jsx";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  MessageSquare,
  Send,
  Loader2,
  CheckCircle2,
  ChevronRight,
  Trophy,
  Sparkles,
  AlertCircle,
  Brain,
  FileSearch,
  ClipboardCheck,
} from "lucide-react";
import clsx from "clsx";

export default function InterviewPage() {
  const { id, filename } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const decodedFilename = decodeURIComponent(filename);

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [nQuestions, setNQuestions] = useState(5);

  const { data: job } = useQuery({
    queryKey: ["job", id],
    queryFn: () => jobsApi.getById(id),
  });

  const cv = job?.cvCache?.[decodedFilename];

  const generateMutation = useMutation({
    mutationFn: async () => {
      setGenerating(true);
      const qs = await interviewsApi.generateQuestions(id, decodedFilename, nQuestions);
      setQuestions(qs);
      setAnswers({});
      setResult(null);
    },
    onError: () => toast.error("Failed to generate questions. Is Ollama running?"),
    onSettled: () => setGenerating(false),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      const unanswered = questions.filter((_, i) => !answers[i]?.trim());
      if (unanswered.length > 0) {
        throw new Error(`Please answer all ${unanswered.length} question(s).`);
      }
      return interviewsApi.submitAnswers(id, {
        cv_filename: decodedFilename,
        questions,
        answers: questions.map((_, i) => answers[i] || ""),
        cv_score: cv?.score ?? 0,
      });
    },
    onSuccess: (data) => {
      setResult(data);
      qc.invalidateQueries({ queryKey: ["job", id] });
      qc.invalidateQueries({ queryKey: ["results", id] });
      toast.success("Interview submitted and saved to MongoDB!");
    },
    onError: (e) => toast.error(e.message || "Submission failed"),
  });

  if (!job) return null;

  const allAnswered = questions.length > 0 && questions.every((_, i) => answers[i]?.trim());
  const answeredCount = questions.filter((_, i) => answers[i]?.trim()).length;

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
              Back to CVs
            </button>
            <div className="hero-kicker">
              <Brain size={12} />
              AI interview mode
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-slate-100">
              Interview review for {decodedFilename}
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-400">
              Generate tailored questions from the candidate CV and role description, then let the platform score each answer.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 xl:w-[450px]">
            <div className="soft-stat">
              <FileSearch size={14} className="text-cyan-300" />
              <p className="mt-4 font-display text-2xl font-semibold text-slate-100">
                {Math.round((cv?.score ?? 0) * 100)}%
              </p>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">CV match</p>
            </div>
            <div className="soft-stat">
              <ClipboardCheck size={14} className="text-emerald-300" />
              <p className="mt-4 font-display text-2xl font-semibold text-slate-100">{answeredCount}</p>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Answered</p>
            </div>
            <div className="soft-stat">
              <Trophy size={14} className="text-amber-300" />
              <p className="mt-4 font-display text-2xl font-semibold text-slate-100">
                {result ? `${Math.round(result.finalScore.final_score * 100)}%` : "--"}
              </p>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Final score</p>
            </div>
          </div>
        </div>
      </section>

      {cv && (
        <div className="card p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <p className="section-heading">Candidate fit snapshot</p>
              <div className="mt-3 max-w-xl">
                <ScoreBar score={cv.score} size="md" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:w-[360px]">
              <div className="soft-stat text-center">
                <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Questions</p>
                <p className="mt-2 font-display text-2xl font-semibold text-slate-100">{questions.length || nQuestions}</p>
              </div>
              <div className="soft-stat text-center">
                <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Weight</p>
                <p className="mt-2 font-display text-2xl font-semibold text-slate-100">60%</p>
              </div>
              <div className="soft-stat text-center">
                <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">CV weight</p>
                <p className="mt-2 font-display text-2xl font-semibold text-slate-100">40%</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {questions.length === 0 && !result && (
        <div className="card p-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-white/[0.05]">
            <Sparkles size={28} className="text-cyan-300" />
          </div>
          <h2 className="mt-5 font-display text-2xl font-semibold text-slate-100">
            Generate interview questions
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-slate-500">
            The model uses the candidate CV and your role description to create targeted questions that help you validate fit.
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            {[3, 5, 7].map((n) => (
              <button
                key={n}
                onClick={() => setNQuestions(n)}
                className={clsx(
                  "h-11 w-11 rounded-2xl text-sm font-mono font-medium transition-all",
                  nQuestions === n
                    ? "bg-gradient-to-br from-indigo-500 to-cyan-400 text-white shadow-[0_12px_28px_rgba(79,70,229,0.32)]"
                    : "border border-white/8 bg-white/[0.04] text-slate-400 hover:border-cyan-400/30 hover:text-slate-100"
                )}
              >
                {n}
              </button>
            ))}
          </div>

          <button
            className="btn-primary mx-auto mt-6"
            onClick={() => generateMutation.mutate()}
            disabled={generating}
          >
            {generating ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Generating questions...
              </>
            ) : (
              <>
                <Sparkles size={15} />
                Generate {nQuestions} Questions
              </>
            )}
          </button>
        </div>
      )}

      {questions.length > 0 && !result && (
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="section-heading">Interview prompts</p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-slate-100">
                  {questions.length} tailored questions
                </h2>
              </div>
              <button
                onClick={() => generateMutation.mutate()}
                disabled={generating}
                className="btn-ghost text-xs"
              >
                {generating ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Sparkles size={12} />
                )}
                Regenerate
              </button>
            </div>
          </div>

          {questions.map((q, i) => (
            <div
              key={i}
              className="card animate-slide-up p-5 space-y-4"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="flex gap-3 text-sm font-medium text-slate-200">
                  <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-300">
                    Q{i + 1}
                  </span>
                  <span>{q}</span>
                </p>
                {answers[i]?.trim() && (
                  <span className="badge-green text-xs shrink-0">
                    <CheckCircle2 size={11} />
                    Answered
                  </span>
                )}
              </div>
              <textarea
                className="input resize-none"
                rows={5}
                placeholder="Write the candidate response here..."
                value={answers[i] || ""}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [i]: e.target.value }))
                }
              />
            </div>
          ))}

          <div className="card flex items-center gap-3 bg-white/[0.03] p-4">
            <AlertCircle size={14} className="shrink-0 text-amber-300" />
            <p className="text-xs leading-6 text-slate-500">
              Final evaluation blends CV relevance with answer quality. Better, more concrete answers raise the interview share of the score.
            </p>
          </div>

          <button
            className="btn-primary w-full"
            onClick={() => submitMutation.mutate()}
            disabled={!allAnswered || submitMutation.isPending}
          >
            {submitMutation.isPending ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Evaluating answers...
              </>
            ) : (
              <>
                <Send size={15} />
                Submit and Evaluate
              </>
            )}
          </button>
        </div>
      )}

      {result && (
        <div className="space-y-4 animate-slide-up">
          <div className="card p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="section-heading">Interview complete</p>
                <h2 className="mt-2 font-display text-2xl font-bold text-slate-100">
                  Final evaluation saved
                </h2>
              </div>
              <button
                className="btn-primary"
                onClick={() => navigate(`/jobs/${id}/results`)}
              >
                <Trophy size={15} />
                View Rankings
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                { label: "CV Score", value: result.finalScore.cv_score, color: "text-cyan-300" },
                { label: "Interview", value: result.finalScore.chatbot_score, color: "text-emerald-300" },
                { label: "Final Score", value: result.finalScore.final_score, color: "text-amber-300" },
              ].map(({ label, value, color }) => (
                <div key={label} className="soft-stat text-center">
                  <p className={`font-display text-4xl font-bold ${color}`}>
                    {Math.round(value * 100)}%
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <ScoreBar score={result.finalScore.final_score} size="lg" />
            </div>
          </div>

          <h3 className="section-heading">Answer breakdown</h3>
          {result.evaluations.map((ev, i) => {
            const pct = Math.round(ev.score * 100);
            const color =
              pct >= 70 ? "text-emerald-300" : pct >= 40 ? "text-amber-300" : "text-rose-300";

            return (
              <div
                key={i}
                className="card animate-slide-up p-5 space-y-4"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="flex gap-3 text-sm font-medium text-slate-300">
                    <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-300">
                      Q{i + 1}
                    </span>
                    {result.questions[i]}
                  </p>
                  <span className={`shrink-0 font-mono text-lg font-bold ${color}`}>{pct}%</span>
                </div>
                <ScoreBar score={ev.score} size="sm" />
                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3 text-xs leading-6 text-slate-500">
                  <span className="font-medium text-slate-400">Candidate answer: </span>
                  {result.answers[i]}
                </div>
                {ev.feedback && (
                  <p className="text-xs leading-6 text-slate-400">{ev.feedback}</p>
                )}
                {(ev.strengths || ev.improvements) && (
                  <div className="grid gap-3 md:grid-cols-2">
                    {ev.strengths && (
                      <div className="rounded-2xl border border-emerald-400/14 bg-emerald-400/6 p-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                          Strengths
                        </p>
                        <p className="mt-2 text-xs leading-6 text-slate-300">{ev.strengths}</p>
                      </div>
                    )}
                    {ev.improvements && (
                      <div className="rounded-2xl border border-amber-300/14 bg-amber-300/6 p-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
                          Improvements
                        </p>
                        <p className="mt-2 text-xs leading-6 text-slate-300">{ev.improvements}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex gap-3">
            <button
              className="btn-ghost flex-1"
              onClick={() => navigate(`/jobs/${id}`)}
            >
              <ArrowLeft size={15} />
              Back to CVs
            </button>
            <button
              className="btn-primary flex-1"
              onClick={() => navigate(`/jobs/${id}/results`)}
            >
              <Trophy size={15} />
              View Rankings
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
