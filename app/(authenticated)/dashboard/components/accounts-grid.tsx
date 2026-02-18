"use client";

import AccountCard from "./account-card";

type Account = {
  id: string;
  name: string;
  type: string;
  balanceCents: number | null;
  lastSyncAt: string | null;
  syncStatus: string;
  rawData: any;
};

type AccountsGridProps = {
  accounts: Account[];
};

export default function AccountsGrid({ accounts }: AccountsGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {accounts.map((account) => (
        <AccountCard key={account.id} account={account} />
      ))}
    </div>
  );
}
