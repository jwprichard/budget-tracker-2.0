import { Suspense } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  subMonths,
  parseISO,
} from "date-fns";
import {
  getCategoryBreakdown,
  getMonthlyTrend,
  getMonthIncome,
} from "@/src/services/reports/report-query-service";
import ReportsPage from "./components/reports-page";
import { ReportSkeleton } from "./components/report-skeleton";

// Force dynamic rendering (don't pre-render at build time)
export const dynamic = "force-dynamic";

export default async function ReportsServerPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const params = await searchParams;

  // Parse selected month (format "yyyy-MM"), default to current month
  const currentMonthStr = format(startOfMonth(new Date()), "yyyy-MM");
  const selectedMonthStr = params.month ?? currentMonthStr;

  // Parse the month string into a Date (first day of the month)
  let selectedMonthDate: Date;
  try {
    selectedMonthDate = parseISO(`${selectedMonthStr}-01`);
  } catch {
    selectedMonthDate = startOfMonth(new Date());
  }

  // Compute date range for selected month
  const monthStart = startOfMonth(selectedMonthDate);
  const monthEnd = endOfMonth(selectedMonthDate);

  // 6-month trend window (5 months back from selected month)
  const trendStart = startOfMonth(subMonths(selectedMonthDate, 5));

  // Fetch all report data in parallel
  const [categoryBreakdown, monthlyTrend, monthIncomeCentsRaw] =
    await Promise.all([
      getCategoryBreakdown(monthStart, monthEnd),
      getMonthlyTrend(trendStart, monthEnd),
      getMonthIncome(monthStart, monthEnd),
    ]);

  // Compute derived hero stats
  const totalSpentCents = categoryBreakdown.reduce(
    (sum, row) => sum + row.totalCents,
    0
  );

  const biggestCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;

  // Find current and previous month in trend data for MoM comparison
  const currentMonthISO = monthStart.toISOString().slice(0, 7); // "yyyy-MM"
  const prevMonthISO = format(subMonths(monthStart, 1), "yyyy-MM");

  const currentMonthTrend = monthlyTrend.find((p) =>
    p.month.startsWith(currentMonthISO)
  );
  const prevMonthTrend = monthlyTrend.find((p) =>
    p.month.startsWith(prevMonthISO)
  );

  let momChangePct: number | null = null;
  if (currentMonthTrend && prevMonthTrend && prevMonthTrend.totalCents > 0) {
    momChangePct =
      ((currentMonthTrend.totalCents - prevMonthTrend.totalCents) /
        prevMonthTrend.totalCents) *
      100;
  }

  // monthIncomeCents is already a number (converted in query service)
  const monthIncomeCents = monthIncomeCentsRaw;

  return (
    <Suspense fallback={<ReportSkeleton />}>
      <ReportsPage
        categoryBreakdown={categoryBreakdown}
        monthlyTrend={monthlyTrend}
        totalSpentCents={totalSpentCents}
        biggestCategory={biggestCategory}
        momChangePct={momChangePct}
        monthIncomeCents={monthIncomeCents}
        selectedMonth={selectedMonthStr}
      />
    </Suspense>
  );
}
