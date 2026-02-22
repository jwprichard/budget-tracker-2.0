"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import Link from "next/link";
import {
  getTransactionsForCategory,
  type TransactionForCategory,
} from "../actions";

interface CategoryTransactionsProps {
  categoryId: string | null;
  monthStart: string;
  monthEnd: string;
}

const nzdFormatter = new Intl.NumberFormat("en-NZ", {
  style: "currency",
  currency: "NZD",
});

function formatNZD(cents: number): string {
  return nzdFormatter.format(Math.abs(cents) / 100);
}

export default function CategoryTransactions({
  categoryId,
  monthStart,
  monthEnd,
}: CategoryTransactionsProps) {
  const [transactions, setTransactions] = useState<TransactionForCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getTransactionsForCategory(categoryId, monthStart, monthEnd)
      .then(setTransactions)
      .finally(() => setLoading(false));
  }, [categoryId, monthStart, monthEnd]);

  // Build the "View all" link
  const dateFrom = monthStart.slice(0, 10); // YYYY-MM-DD
  const dateTo = monthEnd.slice(0, 10);
  const viewAllHref =
    categoryId !== null
      ? `/transactions?categoryId=${categoryId}&dateFrom=${dateFrom}&dateTo=${dateTo}`
      : `/transactions?categoryId=__uncategorized__&dateFrom=${dateFrom}&dateTo=${dateTo}`;

  if (loading) {
    return (
      <div className="pt-2 pb-1 space-y-2 px-1">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="h-8 bg-muted rounded animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="pt-1 pb-2 px-1">
      {transactions.length === 0 ? (
        <p className="text-sm text-muted-foreground py-2 text-center">
          No transactions found
        </p>
      ) : (
        <div className="space-y-1">
          {transactions.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between py-1.5 gap-2"
            >
              <span className="text-xs text-muted-foreground flex-shrink-0 w-12">
                {format(new Date(t.date), "d MMM")}
              </span>
              <span className="text-sm text-foreground flex-1 min-w-0 truncate">
                {t.merchant}
              </span>
              <span className="text-sm font-medium text-red-500 financial-number flex-shrink-0">
                -{formatNZD(t.amountCents)}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 pt-2 border-t border-border">
        <Link
          href={viewAllHref}
          className="text-xs text-primary hover:underline font-medium"
        >
          View all in Transactions
        </Link>
      </div>
    </div>
  );
}
