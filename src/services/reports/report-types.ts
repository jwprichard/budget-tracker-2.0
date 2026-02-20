/**
 * Report Data Types
 *
 * TypeScript types for the reporting data layer.
 */

export interface CategoryBreakdownRow {
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  categoryIcon: string | null;
  totalCents: number;
  transactionCount: number;
}

export interface MonthlyTrendPoint {
  /** ISO date string for the month (first day of month) */
  month: string;
  totalCents: number;
}

export interface ReportData {
  categoryBreakdown: CategoryBreakdownRow[];
  monthlyTrend: MonthlyTrendPoint[];
  monthIncomeCents: number;
  selectedMonth: string;
}
