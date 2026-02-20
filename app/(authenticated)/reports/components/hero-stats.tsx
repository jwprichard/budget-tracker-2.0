"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import type { CategoryBreakdownRow } from "@/src/services/reports/report-types";

interface HeroStatsProps {
  totalSpentCents: number;
  biggestCategory: CategoryBreakdownRow | null;
  momChangePct: number | null;
  monthIncomeCents: number;
}

function formatNZD(cents: number): string {
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function HeroStats({
  totalSpentCents,
  biggestCategory,
  momChangePct,
  monthIncomeCents,
}: HeroStatsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      {/* Card 1: Total Spent */}
      <div className="bg-surface rounded-xl border border-border p-5 shadow-card">
        <p className="text-sm text-muted-foreground mb-1">Total Spent</p>
        <p className="text-xl font-semibold text-foreground financial-number">
          {formatNZD(totalSpentCents)}
        </p>
        {monthIncomeCents > 0 && (
          <p className="text-xs text-muted-foreground mt-1">
            Income: {formatNZD(monthIncomeCents)}
          </p>
        )}
      </div>

      {/* Card 2: Biggest Category */}
      <div className="bg-surface rounded-xl border border-border p-5 shadow-card">
        <p className="text-sm text-muted-foreground mb-1">Biggest Category</p>
        {biggestCategory ? (
          <div>
            <p className="text-xl font-semibold text-foreground">
              {biggestCategory.categoryIcon
                ? `${biggestCategory.categoryIcon} `
                : ""}
              {biggestCategory.categoryName ?? "Uncategorized"}
            </p>
            <p className="text-xs text-muted-foreground mt-1 financial-number">
              {formatNZD(biggestCategory.totalCents)}
            </p>
          </div>
        ) : (
          <p className="text-xl font-semibold text-foreground">—</p>
        )}
      </div>

      {/* Card 3: vs Last Month */}
      <div className="bg-surface rounded-xl border border-border p-5 shadow-card">
        <p className="text-sm text-muted-foreground mb-1">vs Last Month</p>
        {momChangePct === null ? (
          <p className="text-muted-foreground text-sm mt-2">
            No comparison data
          </p>
        ) : momChangePct < 0 ? (
          <div className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-emerald-500 flex-shrink-0" />
            <div>
              <p className="text-xl font-semibold text-emerald-500 financial-number">
                {Math.abs(momChangePct).toFixed(1)}% less
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                than last month
              </p>
            </div>
          </div>
        ) : momChangePct > 0 ? (
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-red-500 flex-shrink-0" />
            <div>
              <p className="text-xl font-semibold text-red-500 financial-number">
                {momChangePct.toFixed(1)}% more
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                than last month
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xl font-semibold text-foreground financial-number">
            0% change
          </p>
        )}
      </div>
    </div>
  );
}
