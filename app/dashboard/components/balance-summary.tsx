"use client";

type Account = {
  balanceCents: number | null;
};

type BalanceSummaryProps = {
  accounts: Account[];
};

export default function BalanceSummary({ accounts }: BalanceSummaryProps) {
  // Calculate total balance in cents
  const totalCents = accounts.reduce((sum, account) => {
    if (account.balanceCents === null) return sum;
    return sum + account.balanceCents;
  }, 0);

  // Format as NZD currency
  const formatter = new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
  });

  const totalDollars = totalCents / 100;
  const formattedTotal = formatter.format(totalDollars);

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-blue-600">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">
            Total Balance
          </p>
          <p className="text-4xl font-bold text-gray-900 mt-2">
            {formattedTotal}
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
        </div>
      </div>
    </div>
  );
}
