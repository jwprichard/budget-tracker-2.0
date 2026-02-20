"use client";

import { useQueryState } from "nuqs";
import {
  format,
  startOfMonth,
  subMonths,
  addMonths,
  parseISO,
  isSameMonth,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HeroStats } from "./hero-stats";
import type {
  CategoryBreakdownRow,
  MonthlyTrendPoint,
} from "@/src/services/reports/report-types";

interface ReportsPageProps {
  categoryBreakdown: CategoryBreakdownRow[];
  monthlyTrend: MonthlyTrendPoint[];
  totalSpentCents: number;
  biggestCategory: CategoryBreakdownRow | null;
  momChangePct: number | null;
  monthIncomeCents: number;
  selectedMonth: string;
}

export default function ReportsPage({
  categoryBreakdown,
  monthlyTrend,
  totalSpentCents,
  biggestCategory,
  momChangePct,
  monthIncomeCents,
  selectedMonth: initialSelectedMonth,
}: ReportsPageProps) {
  const currentMonthStr = format(startOfMonth(new Date()), "yyyy-MM");

  const [selectedMonth, setSelectedMonth] = useQueryState("month", {
    defaultValue: currentMonthStr,
    shallow: false,
  });

  // Parse the current selected month string into a Date
  const selectedMonthDate = parseISO(`${selectedMonth}-01`);
  const isCurrentMonth = isSameMonth(selectedMonthDate, new Date());

  function handlePrevMonth() {
    const prev = subMonths(selectedMonthDate, 1);
    setSelectedMonth(format(startOfMonth(prev), "yyyy-MM"));
  }

  function handleNextMonth() {
    if (!isCurrentMonth) {
      const next = addMonths(selectedMonthDate, 1);
      setSelectedMonth(format(startOfMonth(next), "yyyy-MM"));
    }
  }

  return (
    <div className="p-6 md:p-8 lg:p-10 max-w-7xl mx-auto w-full">
      {/* Page header with month picker */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-foreground">Reports</h1>

        {/* Month picker */}
        <div className="flex items-center gap-1">
          <button
            onClick={handlePrevMonth}
            className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-medium text-foreground min-w-[120px] text-center">
            {format(selectedMonthDate, "MMMM yyyy")}
          </span>
          <button
            onClick={handleNextMonth}
            disabled={isCurrentMonth}
            className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main content — key forces re-render when month changes */}
      <div key={selectedMonth}>
        {/* Hero stat cards */}
        <HeroStats
          totalSpentCents={totalSpentCents}
          biggestCategory={biggestCategory}
          momChangePct={momChangePct}
          monthIncomeCents={monthIncomeCents}
        />

        {/* Chart grid: donut + trend side by side on lg */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Spending Breakdown (donut chart — Plan 02 will replace) */}
          <div className="bg-surface rounded-xl border border-border p-5 shadow-card">
            <h2 className="text-sm font-medium text-foreground mb-4">
              Spending Breakdown
            </h2>
            <div className="flex items-center justify-center h-60 text-muted-foreground text-sm">
              Chart coming in Plan 02
            </div>
          </div>

          {/* Monthly Trend (bar/line chart — Plan 02 will replace) */}
          <div className="bg-surface rounded-xl border border-border p-5 shadow-card">
            <h2 className="text-sm font-medium text-foreground mb-4">
              Monthly Trend
            </h2>
            <div className="flex items-center justify-center h-60 text-muted-foreground text-sm">
              Chart coming in Plan 02
            </div>
          </div>
        </div>

        {/* Category Breakdown table (Plan 02 will replace) */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-card">
          <h2 className="text-sm font-medium text-foreground mb-4">
            Category Breakdown
          </h2>
          {categoryBreakdown.length === 0 ? (
            <p className="text-muted-foreground text-sm py-6 text-center">
              No spending data for this month
            </p>
          ) : (
            <div className="space-y-2">
              {categoryBreakdown.map((row, i) => (
                <div
                  key={row.categoryId ?? `uncategorized-${i}`}
                  className="flex items-center justify-between py-2 border-b border-border last:border-0"
                >
                  <div className="flex items-center gap-2">
                    {row.categoryColor && (
                      <div
                        className="h-3 w-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: row.categoryColor }}
                      />
                    )}
                    <span className="text-sm text-foreground">
                      {row.categoryIcon ? `${row.categoryIcon} ` : ""}
                      {row.categoryName ?? "Uncategorized"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({row.transactionCount} txn
                      {row.transactionCount !== 1 ? "s" : ""})
                    </span>
                  </div>
                  <span className="text-sm font-medium text-foreground financial-number">
                    {new Intl.NumberFormat("en-NZ", {
                      style: "currency",
                      currency: "NZD",
                    }).format(row.totalCents / 100)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
