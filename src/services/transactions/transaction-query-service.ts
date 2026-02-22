/**
 * Transaction Query Service
 *
 * Cursor-based pagination with search/filter for transaction lists.
 * Sorted newest-first with compound orderBy to ensure stable cursor pagination.
 */

import { prisma } from "@/src/lib/db";
import type { Prisma } from "@prisma/client";
import type {
  TransactionQueryParams,
  TransactionPage,
  TransactionSummary,
} from "./transaction-types";

/**
 * Build Prisma where clause from query parameters
 */
function buildWhereClause(
  params: Omit<TransactionQueryParams, "cursor" | "pageSize">
): Prisma.TransactionWhereInput {
  const conditions: Prisma.TransactionWhereInput[] = [];

  // Search across merchant, description, and overlay notes
  if (params.search) {
    const searchTerm = params.search.trim();
    const searchConditions: Prisma.TransactionWhereInput[] = [
      {
        merchant: {
          contains: searchTerm,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: searchTerm,
          mode: "insensitive",
        },
      },
      {
        overlay: {
          notes: {
            contains: searchTerm,
            mode: "insensitive",
          },
        },
      },
    ];

    // If search term is numeric, also search by amount
    const numericAmount = parseFloat(searchTerm);
    if (!isNaN(numericAmount)) {
      const amountCents = Math.round(numericAmount * 100);
      searchConditions.push({
        amountCents: amountCents,
      });
      // Also check negative amount (for expense search)
      searchConditions.push({
        amountCents: -amountCents,
      });
    }

    conditions.push({
      OR: searchConditions,
    });
  }

  // Filter by account IDs
  if (params.accountIds && params.accountIds.length > 0) {
    conditions.push({
      accountId: {
        in: params.accountIds,
      },
    });
  }

  // Filter by date range
  if (params.dateFrom) {
    conditions.push({
      date: {
        gte: params.dateFrom,
      },
    });
  }

  if (params.dateTo) {
    conditions.push({
      date: {
        lte: params.dateTo,
      },
    });
  }

  // Filter by transfers only
  if (params.transfersOnly) {
    conditions.push({
      overlay: {
        isTransfer: true,
      },
    });
  }

  // Filter by category (via overlay.categoryId)
  // Special sentinel "__uncategorized__" filters for transactions with no category assigned
  if (params.categoryId === "__uncategorized__") {
    conditions.push({
      OR: [
        { overlay: { is: null } },
        { overlay: { categoryId: null } },
      ],
    });
  } else if (params.categoryId) {
    conditions.push({
      overlay: {
        categoryId: params.categoryId,
      },
    });
  }

  // Combine all conditions with AND
  return conditions.length > 0 ? { AND: conditions } : {};
}

/**
 * Get paginated transactions with search and filters
 *
 * Uses cursor-based pagination with compound orderBy (date DESC, id DESC)
 * for stable pagination and efficient queries.
 *
 * @param params - Query parameters (cursor, pageSize, search, filters)
 * @returns Paginated transaction result with nextCursor
 */
export async function getTransactions(
  params: TransactionQueryParams
): Promise<TransactionPage> {
  const pageSize = params.pageSize || 50;
  const where = buildWhereClause(params);

  // Fetch one extra to determine if there are more results
  const transactions = await prisma.transaction.findMany({
    where,
    take: pageSize + 1,
    skip: params.cursor ? 1 : 0, // Skip cursor transaction itself
    cursor: params.cursor ? { id: params.cursor } : undefined,
    orderBy: [{ date: "desc" }, { id: "desc" }], // Compound sort for stable pagination
    include: {
      account: true,
      overlay: true,
    },
  });

  // Check if there are more results
  const hasMore = transactions.length > pageSize;

  // Remove extra transaction if present
  const resultTransactions = hasMore
    ? transactions.slice(0, pageSize)
    : transactions;

  // Get next cursor from last transaction
  const nextCursor =
    hasMore && resultTransactions.length > 0
      ? resultTransactions[resultTransactions.length - 1].id
      : null;

  return {
    transactions: resultTransactions,
    nextCursor,
    hasMore,
  };
}

/**
 * Get transaction summary (count and totals)
 *
 * Applies same filters as getTransactions but returns aggregate data.
 *
 * @param params - Query parameters (search, filters, no cursor/pageSize)
 * @returns Transaction count and total in/out amounts
 */
export async function getTransactionSummary(
  params: Omit<TransactionQueryParams, "cursor" | "pageSize">
): Promise<TransactionSummary> {
  const where = buildWhereClause(params);

  // Get count
  const count = await prisma.transaction.count({ where });

  // Get total income (positive amounts)
  const totalInResult = await prisma.transaction.aggregate({
    where: {
      ...where,
      amountCents: {
        gt: 0,
      },
    },
    _sum: {
      amountCents: true,
    },
  });

  // Get total expenses (negative amounts)
  const totalOutResult = await prisma.transaction.aggregate({
    where: {
      ...where,
      amountCents: {
        lt: 0,
      },
    },
    _sum: {
      amountCents: true,
    },
  });

  const totalInCents = totalInResult._sum.amountCents || 0n;
  // Convert negative expenses to positive for display
  const totalOutCents = totalOutResult._sum.amountCents
    ? -totalOutResult._sum.amountCents
    : 0n;

  return {
    count,
    totalInCents,
    totalOutCents,
  };
}
