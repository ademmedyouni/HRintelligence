import clsx from "clsx";

export default function ScoreBar({ score, size = "md", showLabel = true }) {
  const pct = Math.round(score * 100);
  const color =
    pct >= 70
      ? "from-emerald-400 to-cyan-300"
      : pct >= 40
      ? "from-amber-300 to-orange-300"
      : "from-rose-400 to-pink-400";

  const heights = { sm: "h-1", md: "h-1.5", lg: "h-2" };

  return (
    <div className="flex items-center gap-3">
      <div className={clsx("flex-1 overflow-hidden rounded-full bg-white/[0.06]", heights[size])}>
        <div
          className={clsx("h-full rounded-full bg-gradient-to-r transition-all duration-700", color)}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span
          className={clsx(
            "text-xs font-mono font-medium w-10 text-right",
            pct >= 70
              ? "text-emerald-400"
              : pct >= 40
              ? "text-amber-400"
              : "text-rose-400"
          )}
        >
          {pct}%
        </span>
      )}
    </div>
  );
}
