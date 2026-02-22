"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  parseISO,
} from "date-fns";
import type { CategoryBreakdownRow } from "@/src/services/reports/report-types";
import CategoryTransactions from "./category-transactions";

interface CategoryBreakdownProps {
  data: CategoryBreakdownRow[];
  totalCents: number;
  selectedMonth: string; // "yyyy-MM" format
}

const nzdFormatter = new Intl.NumberFormat("en-NZ", {
  style: "currency",
  currency: "NZD",
});

function formatNZD(cents: number): string {
  return nzdFormatter.format(cents / 100);
}

export default function CategoryBreakdown({
  data,
  totalCents,
  selectedMonth,
}: CategoryBreakdownProps) {
  const [expandedCategoryId, setExpandedCategoryId] = useState<
    string | null | undefined
  >(undefined); // undefined = nothing expanded; null = uncategorized expanded

  // Compute month start/end ISO strings for the category transactions query
  const monthDate = parseISO(`${selectedMonth}-01`);
  const monthStart = startOfMonth(monthDate).toISOString();
  const monthEnd = endOfMonth(monthDate).toISOString();

  function toggleCategory(id: string | null) {
    // Toggle: if already expanded, collapse; otherwise expand
    setExpandedCategoryId((prev) => {
      if (prev === id) return undefined;
      return id;
    });
  }

  return (
    <div className="bg-surface rounded-xl border border-border p-6 shadow-card">
      <h2 className="text-base font-semibold text-foreground mb-4">
        Category Breakdown
      </h2>

      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">
          No spending data for this month
        </p>
      ) : (
        <div>
          {data.map((row) => {
            const pct =
              totalCents > 0
                ? ((row.totalCents / totalCents) * 100).toFixed(1)
                : "0.0";
            // Use undefined as "nothing expanded" sentinel; null as uncategorized key
            const rowKey = row.categoryId ?? null;
            const isExpanded = expandedCategoryId === rowKey;

            return (
              <div key={row.categoryId ?? "uncategorized"}>
                {/* Category row */}
                <div
                  className="flex items-center gap-3 py-3 border-b border-border last:border-b-0 hover:bg-surface-alt cursor-pointer transition-colors rounded-lg px-2 -mx-2"
                  onClick={() => toggleCategory(rowKey)}
                  role="button"
                  aria-expanded={isExpanded}
                >
                  {/* Color dot */}
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: row.categoryColor ?? "#9ca3af",
                    }}
                  />

                  {/* Name (with optional emoji icon) */}
                  <span className="text-sm text-foreground flex-1 min-w-0 truncate">
                    {row.categoryIcon ? `${row.categoryIcon} ` : ""}
                    {row.categoryName ?? "Uncategorized"}
                  </span>

                  {/* Amount */}
                  <span className="text-sm font-medium text-foreground financial-number flex-shrink-0">
                    {formatNZD(row.totalCents)}
                  </span>

                  {/* Percentage */}
                  <span className="text-xs text-muted-foreground w-12 text-right flex-shrink-0">
                    {pct}%
                  </span>

                  {/* Chevron */}
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  )}
                </div>

                {/* Inline transaction list when expanded */}
                <div
                  className="grid transition-[grid-template-rows] duration-200"
                  style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}
                >
                  <div className="overflow-hidden">
                    {isExpanded && (
                      <CategoryTransactions
                        categoryId={row.categoryId}
                        monthStart={monthStart}
                        monthEnd={monthEnd}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
