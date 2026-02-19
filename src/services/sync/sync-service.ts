/**
 * Banking Sync Service
 *
 * Fetches accounts and transactions from IBankingProvider (Akahu via adapter),
 * upserts them to the database with deduplication, and yields real-time progress.
 *
 * Architecture:
 * - Uses async generator for SSE streaming
 * - Per-account error handling (partial failures don't block other accounts)
 * - Exponential backoff for transient API failures
 * - Mutex to prevent concurrent syncs
 */

import { backOff } from "exponential-backoff";
import { AkahuAdapter } from "@/src/domain/banking/akahu-adapter";
import { getAkahuClient, getUserToken } from "@/src/lib/akahu/client";
import { prisma } from "@/src/lib/db";
import { applyTransferDetection } from "@/src/services/transfers/transfer-detector";
import { applyCategorizationRules } from "@/src/services/categorization/categorization-service";
import type { SyncProgress, SyncResult } from "./sync-types";

/**
 * Module-level mutex to prevent concurrent syncs
 * Only one sync can run at a time to avoid race conditions
 */
let syncInProgress = false;

/**
 * Check if a sync is currently in progress
 * Used by API routes to reject concurrent requests
 */
export function isSyncInProgress(): boolean {
  return syncInProgress;
}

/**
 * Sync all bank accounts and transactions from Akahu
 *
 * Yields progress events for real-time updates:
 * 1. Fetches accounts from provider
 * 2. Upserts each account to database
 * 3. Fetches transactions for each account (with exponential backoff)
 * 4. Upserts transactions with deduplication
 * 5. Updates account sync status
 *
 * Per-account error handling: Failed accounts are logged and skipped.
 * Other accounts continue syncing (partial failures per CONTEXT.md).
 *
 * @yields {SyncProgress} Real-time progress events for SSE streaming
 */
export async function* syncAllAccounts(): AsyncGenerator<SyncProgress> {
  // Check mutex - reject if sync already running
  if (syncInProgress) {
    yield {
      phase: "error",
      error: "Sync already in progress",
    };
    return;
  }

  // Acquire mutex
  syncInProgress = true;

  // Track sync metrics for final result
  const result: SyncResult = {
    success: true,
    accountsSynced: 0,
    transactionsImported: 0,
    transactionsSkipped: 0,
    errors: [],
    startedAt: new Date(),
    completedAt: new Date(),
  };

  try {
    // Initialize Akahu adapter (IBankingProvider implementation)
    const akahuClient = getAkahuClient();
    const userToken = getUserToken();
    const adapter = new AkahuAdapter(akahuClient, userToken);

    // === PHASE 1: Fetch and upsert accounts ===
    const accounts = await adapter.getAccounts();
    yield {
      phase: "accounts",
      totalAccounts: accounts.length,
    };

    // Find or create the default user (v1 single-user mode)
    const defaultUser = await prisma.user.upsert({
      where: { email: "user@localhost" },
      update: {},
      create: {
        email: "user@localhost",
        name: "Default User",
      },
    });

    // Upsert each account to database
    const dbAccounts = await Promise.all(
      accounts.map((account) =>
        prisma.account.upsert({
          where: {
            externalId_provider: {
              externalId: account.externalId,
              provider: "akahu",
            },
          },
          update: {
            name: account.name,
            type: account.type,
            balanceCents: account.balanceCents,
            balanceUpdatedAt: new Date(),
            rawData: account.rawData as any,
          },
          create: {
            externalId: account.externalId,
            provider: "akahu",
            userId: defaultUser.id,
            name: account.name,
            type: account.type,
            currency: account.currency,
            balanceCents: account.balanceCents,
            balanceUpdatedAt: new Date(),
            rawData: account.rawData as any,
          },
        })
      )
    );

    // === PHASE 2: Fetch and upsert transactions for each account ===
    for (let i = 0; i < dbAccounts.length; i++) {
      const dbAccount = dbAccounts[i];
      const accountIndex = i + 1;

      try {
        // Determine date range for transaction fetch
        // Initial sync: fetch all available history (no artificial limit per user decision)
        // Subsequent syncs: fetch from last sync minus 1 day buffer
        const sinceDate = dbAccount.lastSyncAt
          ? new Date(dbAccount.lastSyncAt.getTime() - 24 * 60 * 60 * 1000) // 1 day buffer
          : new Date("2000-01-01"); // Effectively "all available history"

        // TODO: AkahuAdapter.getTransactions does NOT paginate through cursor pages.
        // Research pitfall 3 warns about this. First sync may be incomplete if account
        // has more transactions than Akahu returns in a single API call.
        // Fix should be added to AkahuAdapter, not here (respects layer boundaries).

        // Fetch transactions with exponential backoff for transient failures
        const transactions = await backOff(
          () => adapter.getTransactions(dbAccount.externalId, sinceDate),
          {
            numOfAttempts: 3,
            startingDelay: 1000,
            timeMultiple: 2,
            retry: (e: any) => {
              // Retry on server errors (5xx) or rate limiting (429)
              return e.status >= 500 || e.status === 429;
            },
          }
        );

        // Yield progress: transactions found
        yield {
          phase: "transactions",
          accountId: dbAccount.id,
          accountName: dbAccount.name,
          transactionsFound: transactions.length,
          currentAccount: accountIndex,
          totalAccounts: dbAccounts.length,
        };

        // Upsert transactions with deduplication
        let imported = 0;
        let skipped = 0;

        // Pre-fetch existing transaction external IDs for this account (for dedup tracking)
        const existingExternalIds = new Set(
          (
            await prisma.transaction.findMany({
              where: { accountId: dbAccount.id },
              select: { externalId: true },
            })
          ).map((tx) => tx.externalId)
        );

        for (const transaction of transactions) {
          // Check if this is a duplicate
          const isDuplicate = existingExternalIds.has(transaction.externalId);

          const upsertResult = await prisma.transaction.upsert({
            where: {
              externalId_accountId: {
                externalId: transaction.externalId,
                accountId: dbAccount.id,
              },
            },
            update: {}, // Transactions are immutable - no updates
            create: {
              externalId: transaction.externalId,
              accountId: dbAccount.id,
              date: transaction.date,
              amountCents: transaction.amountCents,
              currency: transaction.currency,
              merchant: transaction.merchant,
              description: transaction.description,
              type: transaction.type,
              status: transaction.status,
              rawData: transaction.rawData as any,
            },
          });

          // Track import vs skip
          if (isDuplicate) {
            skipped++;
            // Log duplicate skip event
            await prisma.syncLog.create({
              data: {
                event: "duplicate_skipped",
                accountId: dbAccount.id,
                details: {
                  externalId: transaction.externalId,
                  merchant: transaction.merchant,
                  date: transaction.date.toISOString(),
                },
              },
            });
          } else {
            imported++;
            // Add to existing set for subsequent checks in this batch
            existingExternalIds.add(transaction.externalId);
          }
        }

        // Update result with actual counts
        result.transactionsImported += imported;
        result.transactionsSkipped += skipped;

        // Yield progress: transactions imported
        yield {
          phase: "transactions",
          accountId: dbAccount.id,
          accountName: dbAccount.name,
          transactionsImported: imported,
          transactionsSkipped: skipped,
          currentAccount: accountIndex,
          totalAccounts: dbAccounts.length,
        };

        // Update account sync status to success
        await prisma.account.update({
          where: { id: dbAccount.id },
          data: {
            syncStatus: "success",
            lastSyncAt: new Date(),
          },
        });

        result.accountsSynced++;
      } catch (error) {
        // Per-account error handling: log and continue to next account
        const errorMessage =
          error instanceof Error ? error.message : String(error);

        result.errors.push({
          accountId: dbAccount.id,
          accountName: dbAccount.name,
          error: errorMessage,
        });

        // Update account sync status to error
        await prisma.account.update({
          where: { id: dbAccount.id },
          data: {
            syncStatus: "error",
            rawData: {
              ...(dbAccount.rawData as any),
              lastError: errorMessage,
              lastErrorAt: new Date().toISOString(),
            },
          },
        });

        // Yield error progress for this account
        yield {
          phase: "error",
          accountId: dbAccount.id,
          accountName: dbAccount.name,
          error: errorMessage,
        };
      }
    }

    // === PHASE 3: Transfer Detection ===
    yield { phase: "transfers", message: "Detecting transfers..." };

    // Reuse defaultUser from earlier (already fetched)
    if (defaultUser) {
      try {
        await applyTransferDetection(defaultUser.id);
      } catch (error) {
        // Log transfer detection error but don't fail the sync
        console.error("Transfer detection error:", error);
      }
    }

    // === PHASE 4: Auto-categorization ===
    yield { phase: "categorizing", message: "Applying categorization rules..." };
    try {
      await applyCategorizationRules(defaultUser.id);
    } catch (error) {
      console.error("Auto-categorization error:", error);
      // Non-fatal: log and continue
    }

    // === PHASE 5: Complete ===
    result.completedAt = new Date();
    result.success = result.errors.length === 0;

    yield {
      phase: "complete",
      totalAccounts: dbAccounts.length,
    };
  } catch (error) {
    // Global error: something went wrong before account processing
    const errorMessage = error instanceof Error ? error.message : String(error);

    result.success = false;
    result.completedAt = new Date();

    yield {
      phase: "error",
      error: errorMessage,
    };
  } finally {
    // Release mutex
    syncInProgress = false;
  }
}
