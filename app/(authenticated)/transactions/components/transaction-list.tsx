"use client";

/**
 * Transaction List Component
 *
 * Virtualized, date-grouped transaction list with infinite scroll.
 * Uses TanStack Virtual for performance with large lists.
 */

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { startOfDay, isSameDay } from "date-fns";
import type { TransactionWithDetails } from "@/src/services/transactions/transaction-types";
import TransactionRow from "./transaction-row";
import DateGroupHeader from "./date-group-header";
import TransactionSkeleton from "./transaction-skeleton";
import { Loader2 } from "lucide-react";
import { useTransactionFilters } from "@/src/lib/hooks/use-transaction-filters";
import { SearchFilterBar } from "./search-filter-bar";
import { SummaryBar } from "./summary-bar";

type Account = {
  id: string;
  name: string;
  institutionName: string;
};

type Category = {
  id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
};

type TransactionListProps = {
  initialTransactions: TransactionWithDetails[];
  hasMore: boolean;
  summary: {
    count: number;
    totalInCents: number;
    totalOutCents: number;
  };
  accounts: Account[];
  categories: Category[];
};

// Flattened row type for virtualizer
type VirtualRow =
  | { type: "header"; label: string; date: Date; id: string }
  | { type: "transaction"; data: TransactionWithDetails; id: string };

/**
 * Group transactions by date
 */
function groupByDate(transactions: TransactionWithDetails[]): VirtualRow[] {
  const rows: VirtualRow[] = [];
  let lastDate: Date | null = null;

  for (const transaction of transactions) {
    const txDate = startOfDay(new Date(transaction.date));

    // Add date header if date changed
    if (!lastDate || !isSameDay(txDate, lastDate)) {
      rows.push({
        type: "header",
        label: txDate.toISOString(),
        date: txDate,
        id: `header-${txDate.getTime()}`,
      });
      lastDate = txDate;
    }

    // Add transaction row
    rows.push({
      type: "transaction",
      data: transaction,
      id: transaction.id,
    });
  }

  return rows;
}

export default function TransactionList({
  initialTransactions,
  hasMore: initialHasMore,
  summary,
  accounts,
  categories,
}: TransactionListProps) {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pinnedDate, setPinnedDate] = useState<Date | null>(null);
  const [currentSummary, setCurrentSummary] = useState(summary);

  const parentRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);
  const expandedIdRef = useRef<string | null>(null);
  expandedIdRef.current = expandedId;
  const { filters } = useTransactionFilters();

  // Re-fetch when filters change (skip initial mount — SSR data is already loaded)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const fetchFiltered = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();

        if (filters.search) params.set("search", filters.search);
        if (filters.accounts.length > 0)
          params.set("accountIds", filters.accounts.join(","));
        if (filters.dateFrom)
          params.set("dateFrom", filters.dateFrom.toISOString());
        if (filters.dateTo) params.set("dateTo", filters.dateTo.toISOString());
        if (filters.categoryId) params.set("categoryId", filters.categoryId);
        params.set("pageSize", "50");

        const response = await fetch(`/api/transactions?${params}`);
        const data = await response.json();

        setTransactions(data.transactions);
        setHasMore(data.hasMore);
        setExpandedId(null); // Collapse expanded transaction on filter change

        // Update summary if included in response
        if (data.summary) {
          setCurrentSummary(data.summary);
        }
      } catch (error) {
        console.error("Error fetching filtered transactions:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFiltered();
  }, [filters.search, filters.accounts, filters.dateFrom, filters.dateTo, filters.categoryId]);

  // Flatten transactions into virtual rows with headers (memoized to stabilize useEffect deps)
  const virtualRows = useMemo(() => groupByDate(transactions), [transactions]);

  // Setup virtualizer
  const virtualizer = useVirtualizer({
    count: virtualRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: (index) => {
      const row = virtualRows[index];
      if (row.type === "header") return 48;
      // Use ref to avoid stale closure when expandedId changes for off-screen items
      if (row.type === "transaction" && expandedIdRef.current === row.data.id) {
        return 500; // Expanded height (increased from 360 to prevent clipping)
      }
      return 96; // Normal transaction row height
    },
    overscan: 10,
    gap: 2,
    getItemKey: (index) => virtualRows[index]?.id ?? index,
  });

  // Infinite scroll: load more when near bottom
  useEffect(() => {
    const items = virtualizer.getVirtualItems();
    if (items.length === 0) return;

    const lastItem = items[items.length - 1];
    const shouldLoad =
      lastItem.index >= virtualRows.length - 5 && hasMore && !isLoading;

    if (shouldLoad) {
      loadMore();
    }
  }, [virtualizer.getVirtualItems(), hasMore, isLoading, virtualRows.length]);

  // Update pinned date header based on scroll position
  useEffect(() => {
    const element = parentRef.current;
    if (!element) return;

    let rafId: number | null = null;

    const handleScroll = () => {
      if (rafId !== null) return;

      rafId = requestAnimationFrame(() => {
        const scrollTop = element.scrollTop;
        const allItems = virtualizer.getVirtualItems();

        // Find the first item whose start position is >= scrollTop (actually visible)
        // Using scrollTop instead of allItems[0].index avoids overscan buffer items
        let firstVisibleIndex = allItems.length > 0 ? allItems[allItems.length - 1].index : 0;
        for (const item of allItems) {
          if (item.start >= scrollTop) {
            firstVisibleIndex = item.index;
            break;
          }
        }

        // Scan backward from the first truly visible item to find nearest date header
        for (let i = firstVisibleIndex; i >= 0; i--) {
          const row = virtualRows[i];
          if (row.type === "header") {
            setPinnedDate(row.date);
            break;
          }
        }

        rafId = null;
      });
    };

    element.addEventListener("scroll", handleScroll, { passive: true });

    // Initialize pinned date on mount
    handleScroll();

    return () => {
      element.removeEventListener("scroll", handleScroll);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [virtualizer, virtualRows]);

  /**
   * Load more transactions via API
   */
  async function loadMore() {
    if (!hasMore || isLoading) return;

    setIsLoading(true);
    try {
      const lastTransaction = transactions[transactions.length - 1];
      const cursor = lastTransaction?.id;

      const params = new URLSearchParams();
      params.set("cursor", cursor);

      // Include current filters in pagination request
      if (filters.search) params.set("search", filters.search);
      if (filters.accounts.length > 0)
        params.set("accountIds", filters.accounts.join(","));
      if (filters.dateFrom)
        params.set("dateFrom", filters.dateFrom.toISOString());
      if (filters.dateTo) params.set("dateTo", filters.dateTo.toISOString());
      if (filters.categoryId) params.set("categoryId", filters.categoryId);
      params.set("pageSize", "50");

      const response = await fetch(`/api/transactions?${params}`);

      if (!response.ok) {
        throw new Error("Failed to load transactions");
      }

      const data = await response.json();

      setTransactions((prev) => [...prev, ...data.transactions]);
      setHasMore(data.hasMore);
    } catch (error) {
      console.error("Error loading more transactions:", error);
    } finally {
      setIsLoading(false);
    }
  }

  /**
   * Toggle expanded state
   */
  function toggleExpanded(transactionId: string) {
    setExpandedId((prev) => (prev === transactionId ? null : transactionId));
  }

  return (
    <div className="flex flex-col h-full">
      <SearchFilterBar accounts={accounts} categories={categories} scrollContainerRef={parentRef} />
      <SummaryBar
        count={currentSummary.count}
        totalInCents={currentSummary.totalInCents}
        totalOutCents={currentSummary.totalOutCents}
      />
      {pinnedDate && (
        <div className="sticky top-0 z-20">
          <DateGroupHeader date={pinnedDate} />
        </div>
      )}
      <div
        ref={parentRef}
        className="flex-1 overflow-auto"
        style={{ contain: "strict" }}
      >
        {transactions.length === 0 && isLoading ? (
          <TransactionSkeleton />
        ) : (
          <>
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                width: "100%",
                position: "relative",
              }}
            >
              {virtualizer.getVirtualItems().map((virtualItem) => {
                const row = virtualRows[virtualItem.index];

                return (
                  <div
                    key={virtualItem.key}
                    data-index={virtualItem.index}
                    ref={virtualizer.measureElement}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${virtualItem.start}px)`,
                    }}
                  >
                    {row.type === "header" ? (
                      <DateGroupHeader date={row.date} />
                    ) : (
                      <TransactionRow
                        transaction={row.data}
                        isExpanded={expandedId === row.data.id}
                        onClick={() => toggleExpanded(row.data.id)}
                        categories={categories}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Loading indicator at bottom */}
            {isLoading && (
              <div className="flex justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
