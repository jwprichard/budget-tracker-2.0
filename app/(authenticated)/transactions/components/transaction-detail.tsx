"use client";

/**
 * Transaction Detail Component
 *
 * Inline expanded view showing full transaction details with autosaving notes.
 */

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useDebouncedValue } from "@/src/lib/hooks/use-debounced-value";
import { updateTransactionNotes, toggleTransferStatus } from "../actions";
import type { TransactionWithDetails } from "@/src/services/transactions/transaction-types";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

type TransactionDetailProps = {
  transaction: TransactionWithDetails;
};

export default function TransactionDetail({
  transaction,
}: TransactionDetailProps) {
  const [notes, setNotes] = useState(transaction.overlay?.notes || "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">(
    "idle"
  );
  const [isTransfer, setIsTransfer] = useState(
    transaction.overlay?.isTransfer || false
  );

  // Debounce notes for autosave
  const debouncedNotes = useDebouncedValue(notes, 500);

  // Save notes when debounced value changes
  useEffect(() => {
    const serverNotes = transaction.overlay?.notes || "";
    if (debouncedNotes !== serverNotes) {
      saveNotes(debouncedNotes);
    }
  }, [debouncedNotes]);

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

  // Format amount
  const formatter = new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: transaction.currency,
  });
  const amountDollars = Number(transaction.amountCents) / 100;
  const formattedAmount = formatter.format(amountDollars);

  // Format full date/time
  const fullDateTime = format(
    new Date(transaction.date),
    "EEEE, MMMM d, yyyy 'at' h:mm a"
  );

  // Get merchant info
  const merchantLogo = (transaction.rawData as any)?.merchant?.logo || null;
  const merchantName = transaction.merchant || "Unknown";
  const firstLetter = merchantName.charAt(0).toUpperCase();

  // Character count for notes
  const charCount = notes.length;
  const showCharCount = charCount > 400;

  return (
    <div className="border-l-4 border-primary/30 bg-surface-alt/50 p-6 ml-14 mr-4 mb-2 rounded-r-lg space-y-4">
      {/* Merchant section - styled as future clickable */}
      <button
        className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
        title={`View all transactions from ${merchantName}`}
        disabled
      >
        {merchantLogo ? (
          <img
            src={merchantLogo}
            alt={merchantName}
            className="h-12 w-12 rounded-full object-cover"
          />
        ) : (
          <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold">
            {firstLetter}
          </div>
        )}
        <div className="text-left">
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
          className={`font-semibold text-lg financial-number ${
            isTransfer
              ? "text-muted-foreground"
              : transaction.amountCents > 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
          }`}
        >
          {formattedAmount}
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
          placeholder="Add a note..."
          maxLength={500}
          rows={3}
          className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </div>

      {/* Transfer toggle */}
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={handleTransferToggle}
          className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          style={{
            backgroundColor: isTransfer
              ? "hsl(var(--primary))"
              : "hsl(var(--muted))",
          }}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              isTransfer ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
        <label className="text-sm text-foreground cursor-pointer" onClick={handleTransferToggle}>
          {isTransfer ? "Marked as transfer" : "Mark as transfer"}
        </label>
      </div>
    </div>
  );
}
