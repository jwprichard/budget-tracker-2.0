"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format } from "date-fns";
import type { MonthlyTrendPoint } from "@/src/services/reports/report-types";

interface MonthlyTrendProps {
  data: MonthlyTrendPoint[];
}

const nzdCompact = new Intl.NumberFormat("en-NZ", {
  style: "currency",
  currency: "NZD",
  notation: "compact",
});

const nzdFull = new Intl.NumberFormat("en-NZ", {
  style: "currency",
  currency: "NZD",
});

export default function MonthlyTrend({ data }: MonthlyTrendProps) {
  const isEmpty =
    data.length === 0 || data.every((d) => d.totalCents === 0);

  if (isEmpty) {
    return (
      <div className="bg-surface rounded-xl border border-border p-6 shadow-card">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Monthly Trend
        </h2>
        <div className="flex items-center justify-center h-60 text-muted-foreground text-sm">
          No trend data available
        </div>
      </div>
    );
  }

  const chartData = data.map((d) => ({
    label: format(new Date(d.month), "MMM"),
    totalCents: d.totalCents,
  }));

  return (
    <div className="bg-surface rounded-xl border border-border p-6 shadow-card">
      <h2 className="text-base font-semibold text-foreground mb-4">
        Monthly Trend
      </h2>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart
          data={chartData}
          margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
        >
          <defs>
            <linearGradient id="spendingGradient" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="hsl(173, 80%, 40%)"
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor="hsl(173, 80%, 40%)"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="hsl(var(--border))"
          />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis
            tickFormatter={(v: number) => nzdCompact.format(v / 100)}
            tick={{ fontSize: 12 }}
            width={60}
          />
          <Tooltip
            formatter={(value: number) => [nzdFull.format(value / 100), "Spent"]}
          />
          <Area
            type="monotone"
            dataKey="totalCents"
            stroke="hsl(173, 80%, 40%)"
            strokeWidth={2}
            fill="url(#spendingGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
