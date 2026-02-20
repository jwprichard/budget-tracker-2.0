"use server";

import { prisma } from "@/src/lib/db";
import { Prisma } from "@prisma/client";

export interface TransactionForCategory {
  id: string;
  date: string;
  merchant: string;
  amountCents: number;
  accountName: string;
  notes: string | null;
}

/**
 * Fetch up to 10 recent expense transactions for a given category and month range.
 * categoryId=null fetches uncategorized transactions (overlay absent, or overlay.categoryId is null).
 */
export async function getTransactionsForCategory(
  categoryId: string | null,
  monthStart: string,
  monthEnd: string
): Promise<TransactionForCategory[]> {
  const start = new Date(monthStart);
  const end = new Date(monthEnd);

  const baseWhere: Prisma.TransactionWhereInput = {
    date: { gte: start, lte: end },
    amountCents: { lt: 0 },
  };

  const where: Prisma.TransactionWhereInput =
    categoryId === null
      ? {
          ...baseWhere,
          OR: [
            { overlay: { is: null } },
            { overlay: { categoryId: null } },
          ],
        }
      : {
          ...baseWhere,
          overlay: { categoryId },
        };

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      account: { select: { name: true } },
      overlay: { select: { notes: true } },
    },
    orderBy: { date: "desc" },
    take: 10,
  });

  return transactions.map((t) => ({
    id: t.id,
    date: t.date.toISOString(),
    merchant: t.merchant,
    amountCents: Number(t.amountCents),
    accountName: t.account.name,
    notes: t.overlay?.notes ?? null,
  }));
}
