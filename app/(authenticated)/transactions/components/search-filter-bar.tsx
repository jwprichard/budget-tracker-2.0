"use client";

import { useState, useEffect } from "react";
import { useTransactionFilters } from "@/src/lib/hooks/use-transaction-filters";
import { useScrollDirection } from "@/src/lib/hooks/use-scroll-direction";
import { Search, X } from "lucide-react";
import { FilterControls } from "./filter-controls";
import { cn } from "@/src/lib/utils";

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

type SearchFilterBarProps = {
  accounts: Account[];
  categories: Category[];
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
};

export function SearchFilterBar({ accounts, categories, scrollContainerRef }: SearchFilterBarProps) {
  const { filters, setFilters, clearFilters, hasActiveFilters } =
    useTransactionFilters();
  const scrollDirection = useScrollDirection(scrollContainerRef);

  const isVisible = scrollDirection === "up";

  // Local search state with debounce to prevent focus loss on each URL update
  const [localSearch, setLocalSearch] = useState(filters.search);

  // Debounce local search → URL filter sync (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters({ search: localSearch });
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, setFilters]);

  // Sync localSearch back when filters.search changes externally (e.g., clear all)
  useEffect(() => {
    if (filters.search !== localSearch) {
      setLocalSearch(filters.search);
    }
    // Only sync when the URL value changes externally, not when localSearch drives the change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  return (
    <div
      className={cn(
        "z-30 bg-background/95 backdrop-blur-sm transition-all duration-300",
        isVisible
          ? "max-h-[500px] opacity-100 border-b"
          : "max-h-0 opacity-0 overflow-hidden"
      )}
    >
      <div className="container mx-auto p-4 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search transactions..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className={cn(
              "w-full pl-10 pr-10 py-2 rounded-lg border border-input bg-background",
              "focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent",
              "placeholder:text-muted-foreground"
            )}
          />
          {localSearch && (
            <button
              onClick={() => setLocalSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <FilterControls accounts={accounts} categories={categories} />

        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2 items-center">
            {filters.accounts.length > 0 &&
              filters.accounts.map((accountId) => {
                const account = accounts.find((a) => a.id === accountId);
                return (
                  <div
                    key={accountId}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                  >
                    <span>{account?.name || accountId}</span>
                    <button
                      onClick={() =>
                        setFilters({
                          accounts: filters.accounts.filter(
                            (id) => id !== accountId
                          ),
                        })
                      }
                      className="hover:bg-primary/20 rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}

            {filters.datePreset && (
              <div className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                <span>{getDatePresetLabel(filters.datePreset)}</span>
                <button
                  onClick={() =>
                    setFilters({ datePreset: "", dateFrom: null, dateTo: null })
                  }
                  className="hover:bg-primary/20 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {filters.categoryId && (() => {
              const cat = categories.find((c) => c.id === filters.categoryId);
              return cat ? (
                <div className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                  <span>{cat.icon} {cat.name}</span>
                  <button
                    onClick={() => setFilters({ categoryId: "" })}
                    className="hover:bg-primary/20 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : null;
            })()}

            <button
              onClick={clearFilters}
              className="text-sm text-muted-foreground hover:text-foreground underline"
            >
              Clear all
            </button>
          </div>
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
