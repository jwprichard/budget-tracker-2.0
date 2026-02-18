/**
 * Transaction Skeleton Component
 *
 * Loading skeleton that matches transaction row layout.
 */

import { Skeleton } from "@/app/components/ui/skeleton";

export default function TransactionSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 p-4 rounded-lg bg-surface border border-border"
        >
          {/* Icon circle */}
          <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />

          {/* Content */}
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>

          {/* Amount */}
          <Skeleton className="h-5 w-20" />
        </div>
      ))}
    </div>
  );
}
