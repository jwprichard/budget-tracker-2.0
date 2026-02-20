import { Skeleton } from "@/app/components/ui/skeleton";

export function ReportSkeleton() {
  return (
    <div className="p-6 md:p-8 lg:p-10 max-w-7xl mx-auto w-full">
      {/* Page header skeleton */}
      <div className="flex items-center justify-between mb-6">
        <Skeleton className="h-7 w-24" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>

      {/* Hero stat cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="bg-surface rounded-xl border border-border p-5 shadow-card"
          >
            <Skeleton className="h-4 w-24 mb-3" />
            <Skeleton className="h-7 w-32" />
          </div>
        ))}
      </div>

      {/* Chart cards skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="bg-surface rounded-xl border border-border p-5 shadow-card"
          >
            <Skeleton className="h-5 w-40 mb-4" />
            <Skeleton className="h-60 w-full" />
          </div>
        ))}
      </div>

      {/* Category breakdown skeleton */}
      <div className="bg-surface rounded-xl border border-border p-5 shadow-card">
        <Skeleton className="h-5 w-44 mb-4" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}
