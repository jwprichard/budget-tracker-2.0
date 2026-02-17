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
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Budget Tracker
          </h1>
          <p className="text-gray-600">
            Track your spending across all bank accounts
          </p>
        </header>

        {serializedAccounts.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <p className="text-gray-600 text-lg">
              No accounts connected. Configure Akahu credentials to get started.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <BalanceSummary accounts={serializedAccounts} />
            </div>

            <div className="mb-6">
              <SyncButton />
            </div>

            <AccountsGrid accounts={serializedAccounts} />
          </>
        )}
      </div>
    </div>
  );
}
