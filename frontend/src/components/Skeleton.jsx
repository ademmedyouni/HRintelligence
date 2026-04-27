import clsx from "clsx";

export default function Skeleton({ className }) {
  return (
    <div className={clsx("shimmer-bg rounded-xl", className)} />
  );
}

export function SkeletonCard() {
  return (
    <div className="card p-5 space-y-3 animate-fade-in">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-4/5" />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}
