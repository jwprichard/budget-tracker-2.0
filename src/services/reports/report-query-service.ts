/**
 * Report Query Service
 *
 * Raw SQL queries for report data: category breakdown, monthly trend, and income.
 * Uses prisma.$queryRaw with parameterized tagged templates for safety.
 */

import { prisma } from "@/src/lib/db";
import type { CategoryBreakdownRow, MonthlyTrendPoint } from "./report-types";

interface RawCategoryBreakdownRow {
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  categoryIcon: string | null;
  totalCents: bigint;
  transactionCount: bigint;
}

interface RawMonthlyTrendPoint {
  month: Date;
  totalCents: bigint;
}

/**
 * Get category breakdown for a given month range.
 *
 * Returns expenses only (amountCents < 0), grouped by category.
 * Transactions without an overlay or without a category are grouped as "Uncategorized".
 * Transfers are excluded.
 *
 * @param monthStart - Start of month (inclusive)
 * @param monthEnd - End of month (inclusive)
 * @returns Array of category rows sorted by totalCents DESC (raw BigInt values)
 */
export async function getCategoryBreakdown(
  monthStart: Date,
  monthEnd: Date
): Promise<CategoryBreakdownRow[]> {
  const rows = await prisma.$queryRaw<RawCategoryBreakdownRow[]>`
    SELECT
      c.id AS "categoryId",
      c.name AS "categoryName",
      c.color AS "categoryColor",
      c.icon AS "categoryIcon",
      SUM(ABS(t."amountCents"))::bigint AS "totalCents",
      COUNT(t.id)::bigint AS "transactionCount"
    FROM "Transaction" t
    LEFT JOIN "TransactionOverlay" o ON o."transactionId" = t.id
    LEFT JOIN "Category" c ON c.id = o."categoryId"
    WHERE
      t.date >= ${monthStart}
      AND t.date <= ${monthEnd}
      AND t."amountCents" < 0
      AND (o."isTransfer" = false OR o."isTransfer" IS NULL)
    GROUP BY c.id, c.name, c.color, c.icon
    ORDER BY "totalCents" DESC
  `;

  return rows.map((row) => ({
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    categoryColor: row.categoryColor,
    categoryIcon: row.categoryIcon,
    totalCents: Number(row.totalCents),
    transactionCount: Number(row.transactionCount),
  }));
}

/**
 * Get monthly spending trend for a date range.
 *
 * Returns expenses only, grouped by month.
 * Transfers are excluded.
 *
 * @param trendStart - Start of trend window (inclusive)
 * @param trendEnd - End of trend window (inclusive)
 * @returns Array of monthly points sorted by month ASC
 */
export async function getMonthlyTrend(
  trendStart: Date,
  trendEnd: Date
): Promise<MonthlyTrendPoint[]> {
  const rows = await prisma.$queryRaw<RawMonthlyTrendPoint[]>`
    SELECT
      DATE_TRUNC('month', t.date) AS "month",
      SUM(ABS(t."amountCents"))::bigint AS "totalCents"
    FROM "Transaction" t
    LEFT JOIN "TransactionOverlay" o ON o."transactionId" = t.id
    WHERE
      t.date >= ${trendStart}
      AND t.date <= ${trendEnd}
      AND t."amountCents" < 0
      AND (o."isTransfer" = false OR o."isTransfer" IS NULL)
    GROUP BY DATE_TRUNC('month', t.date)
    ORDER BY "month" ASC
  `;

  return rows.map((row) => ({
    month: row.month.toISOString(),
    totalCents: Number(row.totalCents),
  }));
}

/**
 * Get total income for a given month range.
 *
 * Uses prisma.transaction.aggregate (no cross-relation join needed for income).
 *
 * @param monthStart - Start of month (inclusive)
 * @param monthEnd - End of month (inclusive)
 * @returns Income in cents as a number (0 if no income)
 */
export async function getMonthIncome(
  monthStart: Date,
  monthEnd: Date
): Promise<number> {
  const result = await prisma.transaction.aggregate({
    where: {
      date: {
        gte: monthStart,
        lte: monthEnd,
      },
      amountCents: {
        gt: 0,
      },
    },
    _sum: {
      amountCents: true,
    },
  });

  return Number(result._sum.amountCents ?? 0n);
}
