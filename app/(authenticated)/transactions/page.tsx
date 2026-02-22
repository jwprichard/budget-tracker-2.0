import { getTransactions, getTransactionSummary } from "@/src/services/transactions/transaction-query-service";
import TransactionList from "./components/transaction-list";
import SyncButton from "../dashboard/components/sync-button";
import { prisma } from "@/src/lib/db";
import { transactionSearchParamsCache } from "@/src/lib/transaction-search-params";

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

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const params = await transactionSearchParamsCache.parse(searchParams);

  // Fetch initial transactions (first page), filtered by URL search params
  const { transactions, hasMore } = await getTransactions({
    pageSize: 50,
    search: params.search || undefined,
    accountIds: params.accounts.length > 0 ? params.accounts : undefined,
    dateFrom: params.dateFrom ?? undefined,
    dateTo: params.dateTo ?? undefined,
    categoryId: params.categoryId || undefined,
  });

  // Fetch summary with the same filters so summary bar matches displayed transactions
  const summary = await getTransactionSummary({
    search: params.search || undefined,
    accountIds: params.accounts.length > 0 ? params.accounts : undefined,
    dateFrom: params.dateFrom ?? undefined,
    dateTo: params.dateTo ?? undefined,
    categoryId: params.categoryId || undefined,
  });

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

  // Get all non-archived categories for category badges and picker
  const rawCategories = await prisma.category.findMany({
    where: { isArchived: false },
    orderBy: [{ type: "asc" }, { sortOrder: "asc" }],
    select: {
      id: true,
      name: true,
      type: true,
      icon: true,
      color: true,
    },
  });

  // Serialize categories (no BigInt fields, just ensure type is string)
  const categories = rawCategories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    type: cat.type,
    icon: cat.icon,
    color: cat.color,
  }));

  // Serialize BigInt values for client
  const serializedTransactions = transactions.map(serializeTransaction);
  const serializedSummary = {
    count: summary.count,
    totalInCents: Number(summary.totalInCents),
    totalOutCents: Number(summary.totalOutCents),
  };

  return (
    <div className="flex flex-col h-full">
      {/* Empty state */}
      {serializedTransactions.length === 0 ? (
        <div className="flex-1 overflow-auto p-6 md:p-8 lg:p-10">
          <div className="max-w-7xl mx-auto">
            <div className="bg-surface rounded-xl border border-border p-12 text-center">
              <p className="text-muted-foreground text-lg mb-4">
                No transactions yet — sync your accounts to get started
              </p>
              <SyncButton />
            </div>
          </div>
        </div>
      ) : (
        /* Transaction list — needs unbroken height chain for virtualizer */
        <div className="flex-1 min-h-0 px-6 md:px-8 lg:px-10">
          <div className="max-w-7xl mx-auto h-full">
            <TransactionList
              initialTransactions={serializedTransactions}
              hasMore={hasMore}
              summary={serializedSummary}
              accounts={accounts}
              categories={categories}
            />
          </div>
        </div>
      )}
    </div>
  );
}
