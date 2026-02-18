import { getTransactions, getTransactionSummary } from "@/src/services/transactions/transaction-query-service";
import TransactionList from "./components/transaction-list";
import SyncButton from "../dashboard/components/sync-button";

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

  // Serialize BigInt values for client
  const serializedTransactions = transactions.map(serializeTransaction);
  const serializedSummary = {
    count: summary.count,
    totalInCents: Number(summary.totalInCents),
    totalOutCents: Number(summary.totalOutCents),
  };

  return (
    <div className="p-6 md:p-8 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page header */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
            <p className="text-muted-foreground mt-1">
              {summary.count === 0
                ? "No transactions yet"
                : `${summary.count.toLocaleString()} transactions`}
            </p>
          </div>
          <SyncButton />
        </header>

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
  );
}
