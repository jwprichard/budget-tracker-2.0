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
    <div className="bg-gradient-to-br from-primary to-secondary rounded-2xl p-8 shadow-xl">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-medium text-white/80 uppercase tracking-wide mb-3">
            Total Balance
          </p>
          <p className="text-5xl font-bold text-white financial-number">
            {formattedTotal}
          </p>
        </div>
        <div className="text-sm text-white/60">
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
        </div>
      </div>
    </div>
  );
}
