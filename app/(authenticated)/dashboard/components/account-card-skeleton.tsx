import { Skeleton } from "@/app/components/ui/skeleton";

export function AccountCardSkeleton() {
  return (
    <div className="bg-surface rounded-xl border border-border p-6">
      {/* Header area */}
      <div className="flex justify-between items-start mb-4">
        <div className="space-y-2">
          {/* Account name */}
          <Skeleton className="h-5 w-32" />
          {/* Bank name */}
          <Skeleton className="h-4 w-24" />
        </div>
        {/* Type badge */}
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>

      {/* Balance area */}
      <div className="mb-3">
        <Skeleton className="h-9 w-40" />
      </div>

      {/* Last synced area */}
      <Skeleton className="h-4 w-32" />
    </div>
  );
}
