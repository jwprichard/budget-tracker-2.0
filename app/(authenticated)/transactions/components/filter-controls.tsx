"use client";

import { useState } from "react";
import { useTransactionFilters } from "@/src/lib/hooks/use-transaction-filters";
import {
  subDays,
  startOfMonth,
  endOfMonth,
  subMonths,
  startOfDay,
  endOfDay,
  format,
} from "date-fns";
import { ChevronDown, Calendar, Building, Tag } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { CategoryBadge } from "@/app/(authenticated)/categories/components/category-badge";

type Account = {
  id: string;
  name: string;
  institutionName: string;
};

type Category = {
  id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
};

type FilterControlsProps = {
  accounts: Account[];
  categories: Category[];
};

export function FilterControls({ accounts, categories }: FilterControlsProps) {
  const { filters, setFilters } = useTransactionFilters();
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [showDateDropdown, setShowDateDropdown] = useState(false);
  const [showCustomDateInputs, setShowCustomDateInputs] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  const handleAccountToggle = (accountId: string) => {
    const currentAccounts = filters.accounts;
    const newAccounts = currentAccounts.includes(accountId)
      ? currentAccounts.filter((id) => id !== accountId)
      : [...currentAccounts, accountId];

    setFilters({ accounts: newAccounts });
  };

  const handleDatePreset = (preset: string) => {
    const now = new Date();
    let dateFrom: Date;
    let dateTo: Date = endOfDay(now);

    switch (preset) {
      case "7d":
        dateFrom = startOfDay(subDays(now, 7));
        break;
      case "thisMonth":
        dateFrom = startOfMonth(now);
        dateTo = endOfMonth(now);
        break;
      case "lastMonth":
        const lastMonth = subMonths(now, 1);
        dateFrom = startOfMonth(lastMonth);
        dateTo = endOfMonth(lastMonth);
        break;
      case "3months":
        dateFrom = startOfDay(subMonths(now, 3));
        break;
      default:
        return;
    }

    setFilters({
      dateFrom,
      dateTo,
      datePreset: preset,
    });
    setShowDateDropdown(false);
    setShowCustomDateInputs(false);
  };

  const handleCustomDateRange = () => {
    setShowCustomDateInputs(true);
  };

  const accountLabel =
    filters.accounts.length === 0
      ? "All accounts"
      : `${filters.accounts.length} ${filters.accounts.length === 1 ? "account" : "accounts"}`;

  const dateLabel = filters.datePreset
    ? getDatePresetLabel(filters.datePreset)
    : filters.dateFrom || filters.dateTo
      ? "Custom range"
      : "All time";

  const selectedCategory = categories.find((c) => c.id === filters.categoryId) ?? null;

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  return (
    <div className="flex flex-wrap gap-2">
      {/* Account filter */}
      <div className="relative">
        <button
          onClick={() => setShowAccountDropdown(!showAccountDropdown)}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm",
            "transition-colors",
            filters.accounts.length > 0
              ? "bg-primary/10 text-primary border-primary"
              : "bg-background border-input hover:bg-muted"
          )}
        >
          <Building className="h-4 w-4" />
          <span>{accountLabel}</span>
          <ChevronDown className="h-4 w-4" />
        </button>

        {showAccountDropdown && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setShowAccountDropdown(false)}
            />
            <div className="absolute top-full left-0 mt-2 w-64 bg-background border rounded-lg shadow-lg z-40 p-2 max-h-80 overflow-y-auto">
              {accounts.map((account) => (
                <label
                  key={account.id}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-muted rounded cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={filters.accounts.includes(account.id)}
                    onChange={() => handleAccountToggle(account.id)}
                    className="rounded border-input"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      {account.name}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {account.institutionName}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Date range filter */}
      <div className="relative">
        <button
          onClick={() => setShowDateDropdown(!showDateDropdown)}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm",
            "transition-colors",
            filters.datePreset || filters.dateFrom || filters.dateTo
              ? "bg-primary/10 text-primary border-primary"
              : "bg-background border-input hover:bg-muted"
          )}
        >
          <Calendar className="h-4 w-4" />
          <span>{dateLabel}</span>
          <ChevronDown className="h-4 w-4" />
        </button>

        {showDateDropdown && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => {
                setShowDateDropdown(false);
                setShowCustomDateInputs(false);
              }}
            />
            <div className="absolute top-full left-0 mt-2 w-64 bg-background border rounded-lg shadow-lg z-40 p-2">
              <button
                onClick={() => handleDatePreset("7d")}
                className="w-full text-left px-3 py-2 hover:bg-muted rounded text-sm"
              >
                Last 7 days
              </button>
              <button
                onClick={() => handleDatePreset("thisMonth")}
                className="w-full text-left px-3 py-2 hover:bg-muted rounded text-sm"
              >
                This month
              </button>
              <button
                onClick={() => handleDatePreset("lastMonth")}
                className="w-full text-left px-3 py-2 hover:bg-muted rounded text-sm"
              >
                Last month
              </button>
              <button
                onClick={() => handleDatePreset("3months")}
                className="w-full text-left px-3 py-2 hover:bg-muted rounded text-sm"
              >
                Last 3 months
              </button>
              <div className="border-t my-2" />
              <button
                onClick={handleCustomDateRange}
                className="w-full text-left px-3 py-2 hover:bg-muted rounded text-sm"
              >
                Custom range
              </button>

              {showCustomDateInputs && (
                <div className="mt-2 p-2 space-y-2 border-t">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      From
                    </label>
                    <input
                      type="date"
                      value={
                        filters.dateFrom
                          ? format(filters.dateFrom, "yyyy-MM-dd")
                          : ""
                      }
                      onChange={(e) =>
                        setFilters({
                          dateFrom: e.target.value
                            ? new Date(e.target.value)
                            : null,
                          datePreset: "",
                        })
                      }
                      className="w-full px-2 py-1 border rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      To
                    </label>
                    <input
                      type="date"
                      value={
                        filters.dateTo
                          ? format(filters.dateTo, "yyyy-MM-dd")
                          : ""
                      }
                      onChange={(e) =>
                        setFilters({
                          dateTo: e.target.value
                            ? new Date(e.target.value)
                            : null,
                          datePreset: "",
                        })
                      }
                      className="w-full px-2 py-1 border rounded text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Category filter */}
      <div className="relative">
        <button
          onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm",
            "transition-colors",
            filters.categoryId
              ? "bg-primary/10 text-primary border-primary"
              : "bg-background border-input hover:bg-muted"
          )}
        >
          <Tag className="h-4 w-4" />
          {selectedCategory ? (
            <CategoryBadge category={selectedCategory} size="sm" />
          ) : (
            <span>All categories</span>
          )}
          <ChevronDown className="h-4 w-4" />
        </button>

        {showCategoryDropdown && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setShowCategoryDropdown(false)}
            />
            <div className="absolute top-full left-0 mt-2 w-64 bg-background border rounded-lg shadow-lg z-40 p-2 max-h-80 overflow-y-auto">
              {/* All categories (clear) */}
              <button
                onClick={() => {
                  setFilters({ categoryId: "" });
                  setShowCategoryDropdown(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-muted rounded text-sm text-muted-foreground"
              >
                All categories
              </button>

              {/* Expense section */}
              {expenseCategories.length > 0 && (
                <>
                  <div className="px-3 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Expense
                  </div>
                  {expenseCategories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => {
                        setFilters({ categoryId: category.id });
                        setShowCategoryDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-muted rounded"
                    >
                      <CategoryBadge category={category} size="sm" />
                    </button>
                  ))}
                </>
              )}

              {/* Income section */}
              {incomeCategories.length > 0 && (
                <>
                  <div className="px-3 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Income
                  </div>
                  {incomeCategories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => {
                        setFilters({ categoryId: category.id });
                        setShowCategoryDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-muted rounded"
                    >
                      <CategoryBadge category={category} size="sm" />
                    </button>
                  ))}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function getDatePresetLabel(preset: string): string {
  const labels: Record<string, string> = {
    "7d": "Last 7 days",
    thisMonth: "This month",
    lastMonth: "Last month",
    "3months": "Last 3 months",
  };
  return labels[preset] || preset;
}
