"use client";

import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/src/lib/utils";

type AccountCardProps = {
  account: {
    id: string;
    name: string;
    type: string;
    balanceCents: number | null;
    lastSyncAt: string | null;
    syncStatus: string;
    rawData: any;
  };
};

export default function AccountCard({ account }: AccountCardProps) {
  const [showError, setShowError] = useState(false);
  const [, setTick] = useState(0);

  // Update relative time every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, []);

  // Format balance as NZD currency
  const formatter = new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
  });

  const balanceDollars =
    account.balanceCents !== null ? account.balanceCents / 100 : 0;
  const formattedBalance = formatter.format(balanceDollars);

  // Format last sync time
  const lastSyncText = account.lastSyncAt
    ? formatDistanceToNow(new Date(account.lastSyncAt), { addSuffix: true })
    : "Never synced";

  // Get account type badge color (with dark mode variants)
  const typeBadgeColors: Record<string, string> = {
    checking: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    savings: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
    credit: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  };

  const badgeColor = typeBadgeColors[account.type] || "bg-muted text-muted-foreground";

  // Extract bank name (first word of account name or from rawData)
  const bankName =
    (account.rawData as any)?.connection?.name || account.name.split(" ")[0];

  // Handle error state styling
  const isError = account.syncStatus === "error";

  return (
    <div
      className={cn(
        "bg-surface rounded-xl border p-6 transition-shadow duration-200",
        isError
          ? "border-destructive/20 bg-destructive/10"
          : "border-border shadow-card hover:shadow-card-hover"
      )}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-foreground">
            {account.name}
          </h3>
          <p className="text-sm text-muted-foreground">{bankName}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span
            className={cn(
              "px-2 py-1 text-xs font-medium rounded-full",
              badgeColor
            )}
          >
            {account.type}
          </span>
          {isError && (
            <button
              onClick={() => setShowError(!showError)}
              className="px-2 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50 transition-colors"
            >
              Warning
            </button>
          )}
        </div>
      </div>

      <div className="mb-3">
        <p className="text-3xl font-bold text-foreground financial-number">
          {formattedBalance}
        </p>
      </div>

      <div className="text-sm text-muted-foreground">
        <p>Last synced: {lastSyncText}</p>
      </div>

      {showError && isError && (
        <div className="mt-4 p-3 bg-destructive/10 rounded-md border border-destructive/20">
          <p className="text-sm text-destructive font-medium mb-1">
            Sync Error Details
          </p>
          <p className="text-xs text-destructive/90">
            {(account.rawData as any)?.error?.message ||
              "An error occurred during sync. Please try again later."}
          </p>
        </div>
      )}
    </div>
  );
}
