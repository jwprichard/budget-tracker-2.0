"use client";

type SummaryBarProps = {
  count: number;
  totalInCents: number;
  totalOutCents: number;
};

export function SummaryBar({
  count,
  totalInCents,
  totalOutCents,
}: SummaryBarProps) {
  // Format amounts (cents to dollars)
  const formatAmount = (cents: number) => {
    const dollars = cents / 100;
    return new Intl.NumberFormat("en-NZ", {
      style: "currency",
      currency: "NZD",
    }).format(dollars);
  };

  return (
    <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b py-3 px-4">
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="font-medium">{count} transactions</span>
        <span>—</span>
        <span className="text-emerald-600 dark:text-emerald-400 financial-number">
          {formatAmount(totalInCents)} in
        </span>
        <span>•</span>
        <span className="text-red-600 dark:text-red-400 financial-number">
          {formatAmount(totalOutCents)} out
        </span>
      </div>
    </div>
  );
}
