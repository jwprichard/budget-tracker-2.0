"use client";

import { useState } from "react";
import { format } from "date-fns";
import { AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { toggleTransferStatus } from "../actions";
import { cn } from "@/src/lib/utils";

type TransferCandidate = {
  transaction1: {
    id: string;
    merchant: string;
    amountCents: number;
    date: Date;
    accountName: string;
  };
  transaction2: {
    id: string;
    merchant: string;
    amountCents: number;
    date: Date;
    accountName: string;
  };
  confidence: number;
};

type TransferConfirmBannerProps = {
  candidates: TransferCandidate[];
};

export function TransferConfirmBanner({
  candidates: initialCandidates,
}: TransferConfirmBannerProps) {
  const [candidates, setCandidates] = useState(initialCandidates);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);

  if (candidates.length === 0) {
    return null;
  }

  const handleConfirm = async (candidate: TransferCandidate) => {
    setLoading(candidate.transaction1.id);
    try {
      // Mark both transactions as transfers
      await toggleTransferStatus({
        transactionId: candidate.transaction1.id,
        isTransfer: true,
      });
      await toggleTransferStatus({
        transactionId: candidate.transaction2.id,
        isTransfer: true,
      });

      // Remove from candidates list
      setCandidates((prev) =>
        prev.filter((c) => c.transaction1.id !== candidate.transaction1.id)
      );
    } catch (error) {
      console.error("Failed to confirm transfer:", error);
    } finally {
      setLoading(null);
    }
  };

  const handleDismiss = (candidate: TransferCandidate) => {
    // Just remove from local state (doesn't persist dismissal yet)
    setCandidates((prev) =>
      prev.filter((c) => c.transaction1.id !== candidate.transaction1.id)
    );
  };

  const formatAmount = (cents: number) => {
    const dollars = Math.abs(cents) / 100;
    return new Intl.NumberFormat("en-NZ", {
      style: "currency",
      currency: "NZD",
    }).format(dollars);
  };

  return (
    <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-amber-900 dark:text-amber-100">
                Possible transfers detected
              </h3>
              <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                We found {candidates.length} transaction{" "}
                {candidates.length === 1 ? "pair" : "pairs"} that might be
                transfers between your accounts.
              </p>
            </div>
            <button
              onClick={() => setExpanded(!expanded)}
              className="ml-4 text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-100"
            >
              {expanded ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </button>
          </div>

          {expanded && (
            <div className="mt-4 space-y-3">
              {candidates.map((candidate) => (
                <div
                  key={candidate.transaction1.id}
                  className="bg-background/50 rounded-lg p-3 border border-amber-200/50 dark:border-amber-800/50"
                >
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="font-medium">
                          {candidate.transaction1.merchant} (
                          {formatAmount(candidate.transaction1.amountCents)})
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {format(
                            new Date(candidate.transaction1.date),
                            "MMM d, yyyy"
                          )}{" "}
                          • {candidate.transaction1.accountName}
                        </div>
                      </div>
                      <div className="mx-4 text-muted-foreground">⟷</div>
                      <div className="flex-1">
                        <div className="font-medium">
                          {candidate.transaction2.merchant} (
                          {formatAmount(candidate.transaction2.amountCents)})
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {format(
                            new Date(candidate.transaction2.date),
                            "MMM d, yyyy"
                          )}{" "}
                          • {candidate.transaction2.accountName}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t">
                      <span className="text-xs text-muted-foreground">
                        {Math.round(candidate.confidence)}% confidence
                      </span>
                      <div className="flex-1" />
                      <button
                        onClick={() => handleDismiss(candidate)}
                        disabled={loading === candidate.transaction1.id}
                        className="px-3 py-1 text-xs rounded bg-muted hover:bg-muted/80 disabled:opacity-50"
                      >
                        Dismiss
                      </button>
                      <button
                        onClick={() => handleConfirm(candidate)}
                        disabled={loading === candidate.transaction1.id}
                        className={cn(
                          "px-3 py-1 text-xs rounded",
                          "bg-primary text-primary-foreground hover:bg-primary/90",
                          "disabled:opacity-50"
                        )}
                      >
                        {loading === candidate.transaction1.id
                          ? "Confirming..."
                          : "Confirm"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
