/**
 * Transaction Query Types
 *
 * Types for cursor-paginated transaction queries with search and filters.
 */

import type { Transaction, Account, TransactionOverlay } from "@prisma/client";

/**
 * Transaction with related data (account and overlay)
 */
export type TransactionWithDetails = Transaction & {
  account: Account;
  overlay: TransactionOverlay | null;
};

/**
 * Transaction query parameters
 */
export interface TransactionQueryParams {
  cursor?: string; // Transaction ID cursor for pagination
  pageSize?: number; // Number of transactions per page (default 50)
  search?: string; // Search term (merchant, description, notes, amount)
  accountIds?: string[]; // Filter by account IDs
  dateFrom?: Date; // Filter by date range (start)
  dateTo?: Date; // Filter by date range (end)
  transfersOnly?: boolean; // Filter to show only transfers
  categoryId?: string; // Filter by category ID
}

/**
 * Paginated transaction result
 */
export interface TransactionPage {
  transactions: TransactionWithDetails[];
  nextCursor: string | null; // Cursor for next page (null if no more results)
  hasMore: boolean; // Whether there are more results
}

/**
 * Transaction summary (count and totals)
 */
export interface TransactionSummary {
  count: number; // Total transaction count
  totalInCents: bigint; // Total income (positive amounts)
  totalOutCents: bigint; // Total expenses (negative amounts, as positive value)
}
