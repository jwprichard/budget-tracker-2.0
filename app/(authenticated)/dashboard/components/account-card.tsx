"use client";

import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";

type AccountCardProps = {
  account: {
    id: string;
    name: string;
    type: string;
    balanceCents: number | null;
    lastSyncAt: string | null;
    syncStatus: string;
    rawData: any;
  };
};

export default function AccountCard({ account }: AccountCardProps) {
  const [showError, setShowError] = useState(false);
  const [, setTick] = useState(0);

  // Update relative time every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, []);

  // Format balance as NZD currency
  const formatter = new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
  });

  const balanceDollars =
    account.balanceCents !== null ? account.balanceCents / 100 : 0;
  const formattedBalance = formatter.format(balanceDollars);

  // Format last sync time
  const lastSyncText = account.lastSyncAt
    ? formatDistanceToNow(new Date(account.lastSyncAt), { addSuffix: true })
    : "Never synced";

  // Get account type badge color
  const typeBadgeColors: Record<string, string> = {
    checking: "bg-blue-100 text-blue-800",
    savings: "bg-green-100 text-green-800",
    credit: "bg-orange-100 text-orange-800",
  };

  const badgeColor = typeBadgeColors[account.type] || "bg-gray-100 text-gray-800";

  // Extract bank name (first word of account name or from rawData)
  const bankName =
    (account.rawData as any)?.connection?.name || account.name.split(" ")[0];

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {account.name}
          </h3>
          <p className="text-sm text-gray-500">{bankName}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span
            className={`px-2 py-1 text-xs font-medium rounded-full ${badgeColor}`}
          >
            {account.type}
          </span>
          {account.syncStatus === "error" && (
            <button
              onClick={() => setShowError(!showError)}
              className="px-2 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-800 hover:bg-amber-200 transition-colors"
            >
              Warning
            </button>
          )}
        </div>
      </div>

      <div className="mb-3">
        <p className="text-3xl font-bold text-gray-900">{formattedBalance}</p>
      </div>

      <div className="text-sm text-gray-500">
        <p>Last synced: {lastSyncText}</p>
      </div>

      {showError && account.syncStatus === "error" && (
        <div className="mt-4 p-3 bg-red-50 rounded-md border border-red-200">
          <p className="text-sm text-red-800 font-medium mb-1">
            Sync Error Details
          </p>
          <p className="text-xs text-red-700">
            {(account.rawData as any)?.error?.message ||
              "An error occurred during sync. Please try again later."}
          </p>
        </div>
      )}
    </div>
  );
}
