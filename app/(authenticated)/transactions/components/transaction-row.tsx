"use client";

/**
 * Transaction Row Component
 *
 * Mercury/Wise style relaxed card row showing transaction details.
 * Shows merchant icon, merchant name, amount (color-coded), date, account, and category.
 */

import { format } from "date-fns";
import { cn } from "@/src/lib/utils";
import type { TransactionWithDetails } from "@/src/services/transactions/transaction-types";
import { TransferBadge } from "./transfer-badge";

type TransactionRowProps = {
  transaction: TransactionWithDetails;
  isExpanded: boolean;
  onClick: () => void;
};

export default function TransactionRow({
  transaction,
  isExpanded,
  onClick,
}: TransactionRowProps) {
  // Format amount as currency
  const formatter = new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: transaction.currency,
  });
  const amountDollars = Number(transaction.amountCents) / 100;
  const formattedAmount = formatter.format(Math.abs(amountDollars));

  // Determine amount color based on sign and transfer status
  const isTransfer = transaction.overlay?.isTransfer || false;
  const isPositive = transaction.amountCents > 0;
  const amountColorClass = isTransfer
    ? "text-muted-foreground"
    : isPositive
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-red-600 dark:text-red-400";

  // Format date
  const formattedDate = format(new Date(transaction.date), "MMM d, h:mm a");

  // Get merchant icon from rawData if available
  const merchantLogo = (transaction.rawData as any)?.merchant?.logo || null;
  const merchantName = transaction.merchant || "Unknown";
  const firstLetter = merchantName.charAt(0).toUpperCase();

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 p-4 rounded-lg bg-surface transition-colors border-b border-border/50",
        "hover:bg-surface-alt",
        isExpanded && "bg-surface-alt"
      )}
    >
      {/* Merchant icon */}
      <div className="flex-shrink-0">
        {merchantLogo ? (
          <img
            src={merchantLogo}
            alt={merchantName}
            className="h-10 w-10 rounded-full object-cover"
          />
        ) : (
          <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm">
            {firstLetter}
          </div>
        )}
      </div>

      {/* Center content */}
      <div className="flex-1 min-w-0 text-left">
        {isTransfer ? (
          <TransferBadge
            accountName={transaction.account.name}
            isOutgoing={transaction.amountCents < 0}
          />
        ) : (
          <div className="font-medium text-foreground truncate">
            {merchantName}
          </div>
        )}
        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
          <span>{formattedDate}</span>
          <span>•</span>
          <span className="px-2 py-0.5 bg-muted rounded text-xs">
            {transaction.account.name}
          </span>
        </div>
      </div>

      {/* Right side: amount and category */}
      <div className="flex-shrink-0 text-right">
        <div className={cn("font-semibold financial-number", amountColorClass)}>
          {isPositive ? "+" : "-"}
          {formattedAmount}
        </div>
        <div className="mt-1 px-2 py-0.5 bg-muted rounded text-xs text-muted-foreground inline-block">
          Uncategorized
        </div>
      </div>
    </button>
  );
}
