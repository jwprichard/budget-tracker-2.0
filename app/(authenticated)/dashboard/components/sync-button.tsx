"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/src/lib/utils";

export default function SyncButton() {
  const [syncing, setSyncing] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");
  const router = useRouter();

  const handleSync = async () => {
    setSyncing(true);
    setProgressMessage("Starting sync...");

    try {
      // First check if sync is available
      const triggerResponse = await fetch("/api/sync/trigger", {
        method: "POST",
      });

      if (triggerResponse.status === 409) {
        toast.error("Sync already in progress");
        setSyncing(false);
        setProgressMessage("");
        return;
      }

      // Open EventSource connection for progress streaming
      const eventSource = new EventSource("/api/sync/progress");

      eventSource.onmessage = (event) => {
        try {
          const progress = JSON.parse(event.data);

          if (progress.phase === "accounts") {
            setProgressMessage(
              `Found ${progress.totalAccounts || 0} accounts...`
            );
          } else if (progress.phase === "transactions") {
            if (progress.transactionsFound !== undefined) {
              setProgressMessage(
                `Importing from ${progress.accountName}... ${progress.transactionsFound} transactions found`
              );
            } else if (progress.transactionsImported !== undefined) {
              setProgressMessage(
                `Imported ${progress.transactionsImported} from ${progress.accountName}`
              );
            }
          } else if (progress.phase === "error") {
            toast.error(`Failed to sync ${progress.accountName}`);
          } else if (progress.phase === "complete") {
            toast.success(
              `Sync complete: ${progress.transactionsImported || 0} new transactions`
            );
            eventSource.close();
            setSyncing(false);
            setProgressMessage("");
            router.refresh(); // Reload server component data
          }
        } catch (error) {
          console.error("Failed to parse SSE message:", error);
        }
      };

      eventSource.onerror = (error) => {
        console.error("SSE error:", error);
        toast.error("Sync failed — will retry on next scheduled sync");
        eventSource.close();
        setSyncing(false);
        setProgressMessage("");
      };
    } catch (error) {
      console.error("Failed to trigger sync:", error);
      toast.error("Failed to start sync");
      setSyncing(false);
      setProgressMessage("");
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        onClick={handleSync}
        disabled={syncing}
        className={cn(
          "bg-primary text-primary-foreground rounded-lg px-5 py-2.5 font-medium shadow-sm",
          "hover:bg-primary/90 transition-colors duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "flex items-center gap-2"
        )}
      >
        {syncing && (
          <svg
            className="animate-spin h-4 w-4 text-primary-foreground"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        )}
        {syncing ? "Syncing..." : "Sync Now"}
      </button>
      {progressMessage && (
        <p className="text-sm text-muted-foreground">{progressMessage}</p>
      )}
    </div>
  );
}
