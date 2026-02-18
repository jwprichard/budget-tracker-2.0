import { prisma } from "@/src/lib/db";
import { initSyncScheduler } from "@/src/services/sync/sync-scheduler";
import BalanceSummary from "./components/balance-summary";
import SyncButton from "./components/sync-button";
import AccountsGrid from "./components/accounts-grid";

// Force dynamic rendering (don't pre-render at build time)
export const dynamic = "force-dynamic";

// Helper function to extract institution name from account
function getInstitution(account: any): string {
  // Try to get institution from rawData.connection.name
  const connectionName = (account.rawData as any)?.connection?.name;
  if (connectionName) return connectionName;

  // Fall back to extracting first word from account name
  const firstWord = account.name.split(" ")[0];
  return firstWord || account.name;
}

export default async function DashboardPage() {
  // Initialize sync scheduler (singleton guard prevents duplicates)
  if (process.env.NODE_ENV !== "test") {
    initSyncScheduler();
  }

  // Fetch all accounts from database
  const accounts = await prisma.account.findMany();

  // Sort accounts by institution, then alphabetically by name within each institution
  const sortedAccounts = accounts.sort((a, b) => {
    const instA = getInstitution(a);
    const instB = getInstitution(b);
    if (instA !== instB) return instA.localeCompare(instB);
    return a.name.localeCompare(b.name);
  });

  // Serialize BigInt balanceCents to number for client components
  const serializedAccounts = sortedAccounts.map((account) => ({
    id: account.id,
    externalId: account.externalId,
    provider: account.provider,
    name: account.name,
    type: account.type,
    currency: account.currency,
    balanceCents: account.balanceCents ? Number(account.balanceCents) : null,
    balanceUpdatedAt: account.balanceUpdatedAt?.toISOString() || null,
    lastSyncAt: account.lastSyncAt?.toISOString() || null,
    syncStatus: account.syncStatus,
    rawData: account.rawData,
  }));

  return (
    <div className="p-6 md:p-8 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page header */}
        <header>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Overview of all your bank accounts and transactions
          </p>
        </header>

        {/* Sync controls */}
        <div className="flex justify-end">
          <SyncButton />
        </div>

        {serializedAccounts.length === 0 ? (
          <div className="bg-surface rounded-xl border border-border p-12 text-center">
            <p className="text-muted-foreground text-lg">
              No accounts connected. Click Sync Now to import your bank accounts.
            </p>
          </div>
        ) : (
          <>
            {/* Hero balance summary */}
            <BalanceSummary accounts={serializedAccounts} />

            {/* Accounts grid */}
            <AccountsGrid accounts={serializedAccounts} />
          </>
        )}
      </div>
    </div>
  );
}
