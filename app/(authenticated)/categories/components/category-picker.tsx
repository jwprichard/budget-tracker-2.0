"use client";

/**
 * CategoryPicker Component
 *
 * Searchable dropdown for category selection with type-to-filter.
 * Groups categories by type (Expense/Income) with "No category" clear option.
 */

import { useState } from "react";
import { CategoryBadge } from "./category-badge";

type Category = {
  id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
};

type CategoryPickerProps = {
  categories: Category[];
  value: string | null;
  onChange: (categoryId: string | null) => void;
};

export function CategoryPicker({
  categories,
  value,
  onChange,
}: CategoryPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedCategory = categories.find((c) => c.id === value) ?? null;

  // Filter non-archived categories (all passed in are already non-archived)
  // Filter by search term
  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const expenseCategories = filtered.filter((c) => c.type === "EXPENSE");
  const incomeCategories = filtered.filter((c) => c.type === "INCOME");

  function handleSelect(categoryId: string | null) {
    onChange(categoryId);
    setIsOpen(false);
    setSearch("");
  }

  function handleOpen(e: React.MouseEvent) {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  }

  return (
    <div
      className="relative inline-block"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Trigger button */}
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-1 text-sm hover:opacity-80 transition-opacity"
      >
        {selectedCategory ? (
          <CategoryBadge category={selectedCategory} size="sm" />
        ) : (
          <span className="px-2 py-0.5 bg-muted rounded-full text-xs text-muted-foreground border border-border">
            Uncategorized
          </span>
        )}
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-30"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
              setSearch("");
            }}
          />

          {/* Dropdown panel */}
          <div
            className="absolute top-full left-0 mt-1 w-64 bg-background border rounded-lg shadow-lg z-40 p-2"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search input */}
            <input
              type="text"
              autoFocus
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-2 py-1 mb-2 border rounded text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />

            {/* Scrollable list */}
            <div className="max-h-80 overflow-y-auto space-y-0.5">
              {/* No category option */}
              <button
                type="button"
                onClick={() => handleSelect(null)}
                className="w-full text-left px-2 py-1.5 rounded hover:bg-muted text-sm text-muted-foreground"
              >
                No category
              </button>

              {/* Expense section */}
              {expenseCategories.length > 0 && (
                <>
                  <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Expense
                  </div>
                  {expenseCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => handleSelect(category.id)}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-muted"
                    >
                      <CategoryBadge category={category} size="sm" />
                    </button>
                  ))}
                </>
              )}

              {/* Income section */}
              {incomeCategories.length > 0 && (
                <>
                  <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Income
                  </div>
                  {incomeCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => handleSelect(category.id)}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-muted"
                    >
                      <CategoryBadge category={category} size="sm" />
                    </button>
                  ))}
                </>
              )}

              {/* No results */}
              {filtered.length === 0 && (
                <div className="px-2 py-3 text-sm text-muted-foreground text-center">
                  No categories found
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
