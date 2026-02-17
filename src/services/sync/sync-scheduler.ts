/**
 * Sync Scheduler
 *
 * Runs automatic hourly sync using node-cron.
 * Includes singleton guard to prevent duplicate schedulers during HMR (Hot Module Reload).
 *
 * Research pitfall 2: Next.js dev mode can re-import modules, creating duplicate
 * cron jobs. The singleton guard prevents this.
 */

import cron from "node-cron";
import { syncAllAccounts } from "./sync-service";

/**
 * Module-level singleton guard
 * Prevents duplicate cron jobs during HMR in development
 */
let schedulerInitialized = false;

/**
 * Initialize the sync scheduler
 *
 * Schedules automatic sync to run every hour at minute 0.
 * Safe to call multiple times - only initializes once.
 *
 * Call this at application startup (e.g., in root layout or middleware).
 */
export function initSyncScheduler(): void {
  // Singleton guard: only initialize once
  if (schedulerInitialized) {
    console.log("[SYNC] Scheduler already initialized, skipping");
    return;
  }

  // Schedule sync to run every hour at minute 0
  // Cron pattern: "minute hour day month weekday"
  // "0 * * * *" = minute 0 of every hour
  cron.schedule("0 * * * *", async () => {
    console.log("[SYNC] Starting scheduled sync");

    try {
      // Iterate through async generator to consume all progress events
      for await (const progress of syncAllAccounts()) {
        // Log progress for server-side visibility
        if (progress.phase === "accounts") {
          console.log(`[SYNC] Found ${progress.totalAccounts} accounts`);
        } else if (progress.phase === "transactions") {
          console.log(
            `[SYNC] Account ${progress.currentAccount}/${progress.totalAccounts}: ${progress.accountName} - ${progress.transactionsFound || 0} transactions found`
          );
        } else if (progress.phase === "complete") {
          console.log(`[SYNC] Completed successfully`);
        } else if (progress.phase === "error") {
          console.error(`[SYNC] Error: ${progress.error}`);
        }
      }
    } catch (error) {
      console.error(
        "[SYNC] Scheduled sync failed:",
        error instanceof Error ? error.message : error
      );
    }
  });

  schedulerInitialized = true;
  console.log("[SYNC] Scheduler initialized: hourly at minute 0");
}
