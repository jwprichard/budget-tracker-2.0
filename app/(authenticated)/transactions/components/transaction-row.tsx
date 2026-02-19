"use client";

/**
 * Transaction Row Component
 *
 * Mercury/Wise style relaxed card row showing transaction details.
 * Morphs between compact and expanded states in place.
 */

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { cn } from "@/src/lib/utils";
import type { TransactionWithDetails } from "@/src/services/transactions/transaction-types";
import { TransferBadge } from "./transfer-badge";
import { useDebouncedValue } from "@/src/lib/hooks/use-debounced-value";
import { updateTransactionNotes, toggleTransferStatus, assignCategory } from "../actions";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { CategoryBadge } from "@/app/(authenticated)/categories/components/category-badge";
import { CategoryPicker } from "@/app/(authenticated)/categories/components/category-picker";

type Category = {
  id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
};

type TransactionRowProps = {
  transaction: TransactionWithDetails;
  isExpanded: boolean;
  onClick: () => void;
  categories: Category[];
};

export default function TransactionRow({
  transaction,
  isExpanded,
  onClick,
  categories,
}: TransactionRowProps) {
  // Local state for notes and transfer status (for expanded view)
  const [notes, setNotes] = useState(transaction.overlay?.notes || "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">(
    "idle"
  );
  const [isTransfer, setIsTransfer] = useState(
    transaction.overlay?.isTransfer || false
  );
  // Local state for category (optimistic update)
  const [categoryId, setCategoryId] = useState<string | null>(
    transaction.overlay?.categoryId ?? null
  );

  // Debounce notes for autosave
  const debouncedNotes = useDebouncedValue(notes, 500);

  // Save notes when debounced value changes
  useEffect(() => {
    const serverNotes = transaction.overlay?.notes || "";
    if (debouncedNotes !== serverNotes && isExpanded) {
      saveNotes(debouncedNotes);
    }
  }, [debouncedNotes, isExpanded]);

  /**
   * Save notes to server
   */
  async function saveNotes(notesValue: string) {
    setSaveStatus("saving");
    setIsSaving(true);

    try {
      const result = await updateTransactionNotes({
        transactionId: transaction.id,
        notes: notesValue,
      });

      if (!result.success) {
        throw new Error(result.error || "Failed to save notes");
      }

      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch (error) {
      console.error("Error saving notes:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save notes"
      );
    } finally {
      setIsSaving(false);
    }
  }

  /**
   * Save notes on blur (immediate, no debounce)
   */
  async function handleBlur() {
    const serverNotes = transaction.overlay?.notes || "";
    if (notes !== serverNotes) {
      await saveNotes(notes);
    }
  }

  /**
   * Toggle transfer status
   */
  async function handleTransferToggle() {
    const newStatus = !isTransfer;
    setIsTransfer(newStatus);

    try {
      const result = await toggleTransferStatus({
        transactionId: transaction.id,
        isTransfer: newStatus,
      });

      if (!result.success) {
        throw new Error(result.error || "Failed to toggle transfer status");
      }

      toast.success(
        newStatus ? "Marked as transfer" : "Unmarked as transfer"
      );
    } catch (error) {
      console.error("Error toggling transfer:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to update transfer status"
      );
      // Revert on error
      setIsTransfer(!newStatus);
    }
  }

  // Derive current category from local state
  const currentCategory = categories.find((c) => c.id === categoryId) ?? null;

  /**
   * Assign category with optimistic update
   */
  async function handleCategoryChange(newCategoryId: string | null) {
    const prevCategoryId = categoryId;
    setCategoryId(newCategoryId); // Optimistic update

    try {
      const result = await assignCategory({
        transactionId: transaction.id,
        categoryId: newCategoryId,
      });

      if (!result.success) {
        throw new Error(result.error || "Failed to assign category");
      }
    } catch (error) {
      console.error("Error assigning category:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to assign category"
      );
      // Revert on error
      setCategoryId(prevCategoryId);
    }
  }

  // Format amount as currency
  const formatter = new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: transaction.currency,
  });
  const amountDollars = Number(transaction.amountCents) / 100;
  const formattedAmount = formatter.format(Math.abs(amountDollars));
  const formattedAmountWithSign = formatter.format(amountDollars);

  // Determine amount color based on sign and transfer status
  const isPositive = transaction.amountCents > 0;
  const amountColorClass = isTransfer
    ? "text-muted-foreground"
    : isPositive
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-red-600 dark:text-red-400";

  // Format dates
  const formattedDate = format(new Date(transaction.date), "MMM d, h:mm a");
  const fullDateTime = format(
    new Date(transaction.date),
    "EEEE, MMMM d, yyyy 'at' h:mm a"
  );

  // Get merchant icon from rawData if available
  const merchantLogo = (transaction.rawData as any)?.merchant?.logo || null;
  const merchantName = transaction.merchant || "Unknown";
  const firstLetter = merchantName.charAt(0).toUpperCase();

  // Character count for notes
  const charCount = notes.length;
  const showCharCount = charCount > 400;

  // Render compact view
  if (!isExpanded) {
    return (
      <button
        onClick={onClick}
        className={cn(
          "w-full flex items-center gap-4 p-4 rounded-lg bg-surface transition-all",
          "hover:bg-surface-alt"
        )}
      >
        {/* Merchant icon */}
        <div className="flex-shrink-0 transition-all">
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
          <div className="mt-1">
            {currentCategory ? (
              <CategoryBadge category={currentCategory} size="sm" />
            ) : (
              <span className="px-2 py-0.5 bg-muted rounded text-xs text-muted-foreground inline-block">
                Uncategorized
              </span>
            )}
          </div>
        </div>
      </button>
    );
  }

  // Render expanded view - morphed in place
  return (
    <div
      className={cn(
        "w-full rounded-lg bg-surface-alt transition-all p-6 space-y-4"
      )}
    >
      {/* Merchant section - morphed from compact */}
      <button
        onClick={onClick}
        className="w-full flex items-center gap-3 hover:opacity-80 transition-opacity"
        title={`Click to collapse`}
      >
        {merchantLogo ? (
          <img
            src={merchantLogo}
            alt={merchantName}
            className="h-12 w-12 rounded-full object-cover transition-all"
          />
        ) : (
          <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold transition-all">
            {firstLetter}
          </div>
        )}
        <div className="text-left flex-1">
          <div className="font-semibold text-lg text-foreground">
            {merchantName}
          </div>
          <div className="text-sm text-muted-foreground">{fullDateTime}</div>
        </div>
      </button>

      {/* Account info */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Account:</span>
        <span className="font-medium text-foreground">
          {transaction.account.name}
        </span>
      </div>

      {/* Amount */}
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-sm">Amount:</span>
        <span
          className={cn("font-semibold text-lg financial-number", amountColorClass)}
        >
          {formattedAmountWithSign}
        </span>
      </div>

      {/* Original bank description */}
      <div className="space-y-1">
        <label className="text-sm text-muted-foreground">
          Bank Description:
        </label>
        <p className="text-sm text-foreground">{transaction.description}</p>
      </div>

      {/* Transfer status indicator */}
      {isTransfer && transaction.overlay?.transferMatchId && (
        <div className="px-3 py-2 bg-primary/10 border border-primary/20 rounded-md text-sm">
          <span className="text-primary font-medium">Transfer Detected</span>
          <span className="text-muted-foreground ml-2">
            Matched with another transaction
          </span>
        </div>
      )}

      {/* Category field */}
      <div
        className="flex items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-sm text-muted-foreground">Category:</span>
        <CategoryPicker
          categories={categories}
          value={categoryId}
          onChange={handleCategoryChange}
        />
      </div>

      {/* Notes field */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-foreground">Notes</label>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {saveStatus === "saving" && (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Saving...</span>
              </>
            )}
            {saveStatus === "saved" && <span className="text-emerald-600 dark:text-emerald-400">Saved</span>}
            {showCharCount && <span>{charCount}/500</span>}
          </div>
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={handleBlur}
          onClick={(e) => e.stopPropagation()}
          placeholder="Add a note..."
          maxLength={500}
          rows={3}
          className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </div>

      {/* Transfer toggle */}
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleTransferToggle();
          }}
          className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          style={{
            backgroundColor: isTransfer
              ? "hsl(var(--primary))"
              : "hsl(var(--muted))",
          }}
        >
          <span
            className={cn(
              "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
              isTransfer ? "translate-x-6" : "translate-x-1"
            )}
          />
        </button>
        <label
          className="text-sm text-foreground cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            handleTransferToggle();
          }}
        >
          {isTransfer ? "Marked as transfer" : "Mark as transfer"}
        </label>
      </div>
    </div>
  );
}
