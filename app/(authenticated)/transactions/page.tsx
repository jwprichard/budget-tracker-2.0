import { getTransactions, getTransactionSummary } from "@/src/services/transactions/transaction-query-service";
import TransactionList from "./components/transaction-list";
import { SearchFilterBar } from "./components/search-filter-bar";
import { SummaryBar } from "./components/summary-bar";
import { TransferConfirmBanner } from "./components/transfer-confirm-banner";
import SyncButton from "../dashboard/components/sync-button";
import { prisma } from "@/src/lib/db";

// Force dynamic rendering (don't pre-render at build time)
export const dynamic = "force-dynamic";

/**
 * Serialize BigInt values for client components
 */
function serializeTransaction(transaction: any) {
  return {
    ...transaction,
    amountCents: Number(transaction.amountCents),
    account: {
      ...transaction.account,
      balanceCents: transaction.account.balanceCents
        ? Number(transaction.account.balanceCents)
        : null,
      balanceUpdatedAt: transaction.account.balanceUpdatedAt?.toISOString() || null,
      lastSyncAt: transaction.account.lastSyncAt?.toISOString() || null,
    },
    date: transaction.date.toISOString(),
  };
}

export default async function TransactionsPage() {
  // Fetch initial transactions (first page)
  const { transactions, hasMore } = await getTransactions({
    pageSize: 50,
  });

  // Fetch summary
  const summary = await getTransactionSummary({});

  // Get all accounts for filter dropdown
  const rawAccounts = await prisma.account.findMany({
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
      rawData: true,
    },
  });

  // Extract institution name from rawData
  const accounts = rawAccounts.map((acc) => ({
    id: acc.id,
    name: acc.name,
    institutionName:
      (acc.rawData as any)?.connection?.name || "Unknown Bank",
  }));

  // Query pending transfer candidates (confidence >= 50% and < 80%, not yet approved)
  const pendingTransfers = await prisma.transaction.findMany({
    where: {
      OR: [
        { overlay: null },
        { overlay: { isTransfer: false } },
      ],
      // This is a simplified query - in production would need to check confidence scores
      // For now, just return empty array
    },
    take: 0,
  });

  // Serialize BigInt values for client
  const serializedTransactions = transactions.map(serializeTransaction);
  const serializedSummary = {
    count: summary.count,
    totalInCents: Number(summary.totalInCents),
    totalOutCents: Number(summary.totalOutCents),
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search and filter bar */}
      <SearchFilterBar accounts={accounts} />

      {/* Summary bar */}
      <SummaryBar
        count={serializedSummary.count}
        totalInCents={serializedSummary.totalInCents}
        totalOutCents={serializedSummary.totalOutCents}
      />

      <div className="flex-1 overflow-auto p-6 md:p-8 lg:p-10">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Transfer confirmation banner */}
          {pendingTransfers.length > 0 && (
            <TransferConfirmBanner candidates={[]} />
          )}

          {/* Empty state */}
          {serializedTransactions.length === 0 ? (
            <div className="bg-surface rounded-xl border border-border p-12 text-center">
              <p className="text-muted-foreground text-lg mb-4">
                No transactions yet — sync your accounts to get started
              </p>
              <SyncButton />
            </div>
          ) : (
            /* Transaction list */
            <TransactionList
              initialTransactions={serializedTransactions}
              hasMore={hasMore}
              summary={serializedSummary}
            />
          )}
        </div>
      </div>
    </div>
  );
}
