"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { CategoryBreakdownRow } from "@/src/services/reports/report-types";

interface SpendingDonutProps {
  data: CategoryBreakdownRow[];
  totalCents: number;
}

const nzdFormatter = new Intl.NumberFormat("en-NZ", {
  style: "currency",
  currency: "NZD",
});

function formatNZD(cents: number): string {
  return nzdFormatter.format(cents / 100);
}

export default function SpendingDonut({ data, totalCents }: SpendingDonutProps) {
  if (data.length === 0) {
    return (
      <div className="bg-surface rounded-xl border border-border p-6 shadow-card">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Spending Breakdown
        </h2>
        <div className="flex items-center justify-center h-60 text-muted-foreground text-sm">
          No spending data for this month
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-border p-6 shadow-card">
      <h2 className="text-base font-semibold text-foreground mb-4">
        Spending Breakdown
      </h2>
      <div className="flex gap-4" style={{ height: 260 }}>
        {/* Donut chart — ~55% width */}
        <div className="relative flex-shrink-0" style={{ width: "55%" }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="totalCents"
                nameKey="categoryName"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={2}
                startAngle={90}
                endAngle={-270}
              >
                {data.map((slice) => (
                  <Cell
                    key={slice.categoryId ?? "uncategorized"}
                    fill={slice.categoryColor ?? "#9ca3af"}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [formatNZD(value), "Amount"]}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center total text — absolutely positioned over chart */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              textAlign: "center",
              pointerEvents: "none",
            }}
          >
            <div className="text-xs text-muted-foreground">Total</div>
            <div className="text-lg font-bold text-foreground financial-number">
              {formatNZD(totalCents)}
            </div>
          </div>
        </div>

        {/* Legend list — takes remaining space */}
        <div className="flex-1 overflow-y-auto space-y-2 py-1">
          {data.map((slice) => {
            const pct =
              totalCents > 0
                ? ((slice.totalCents / totalCents) * 100).toFixed(1)
                : "0.0";
            return (
              <div
                key={slice.categoryId ?? "uncategorized"}
                className="flex items-center gap-2"
              >
                {/* Color dot */}
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0 inline-block"
                  style={{
                    backgroundColor: slice.categoryColor ?? "#9ca3af",
                  }}
                />
                {/* Category name */}
                <span className="text-sm text-foreground truncate flex-1 min-w-0">
                  {slice.categoryName ?? "Uncategorized"}
                </span>
                {/* Amount + percentage */}
                <div className="text-right flex-shrink-0">
                  <div className="text-sm font-medium text-foreground financial-number">
                    {formatNZD(slice.totalCents)}
                  </div>
                  <div className="text-xs text-muted-foreground">{pct}%</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
