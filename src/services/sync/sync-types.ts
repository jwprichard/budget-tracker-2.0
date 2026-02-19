/**
 * Sync Service Types
 *
 * Types for the banking sync service that fetches accounts and transactions
 * from IBankingProvider and upserts them to the database with deduplication.
 */

/**
 * Sync progress event for real-time updates during sync
 * Used by async generator to stream progress to API consumers
 */
export interface SyncProgress {
  /** Current phase of the sync process */
  phase: "accounts" | "transactions" | "transfers" | "categorizing" | "complete" | "error";

  /** Progress message for UI (optional, for transfers phase) */
  message?: string;

  /** Account being synced (for transaction phase) */
  accountId?: string;

  /** Human-readable account name */
  accountName?: string;

  /** Number of transactions found for current account */
  transactionsFound?: number;

  /** Number of transactions imported (new) */
  transactionsImported?: number;

  /** Number of transactions skipped (already existed) */
  transactionsSkipped?: number;

  /** Total number of accounts to sync */
  totalAccounts?: number;

  /** Current account index (1-based) */
  currentAccount?: number;

  /** Error message if phase is 'error' */
  error?: string;
}

/**
 * Final sync result after completion
 * Summary of what was synced and any errors encountered
 */
export interface SyncResult {
  /** Whether sync completed successfully (may have partial failures) */
  success: boolean;

  /** Number of accounts synced successfully */
  accountsSynced: number;

  /** Total transactions imported (new) */
  transactionsImported: number;

  /** Total transactions skipped (duplicates) */
  transactionsSkipped: number;

  /** Per-account errors (partial failures) */
  errors: Array<{
    accountId: string;
    accountName: string;
    error: string;
  }>;

  /** When sync started */
  startedAt: Date;

  /** When sync completed */
  completedAt: Date;
}

/**
 * Sync service status
 * Used to prevent concurrent syncs
 */
export type SyncStatus = "idle" | "syncing";
