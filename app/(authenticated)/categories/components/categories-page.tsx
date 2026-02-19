"use client";

/**
 * CategoriesPage Component
 *
 * Client component with Categories/Rules tab switcher.
 * Categories tab: shows all expense and income categories.
 * Rules tab: shows drag-and-drop sortable rule list.
 */

import { useState } from "react";
import { CategoryList } from "./category-list";
import { RuleList } from "./rule-list";
import { cn } from "@/src/lib/utils";

type Category = {
  id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
  isDefault: boolean;
  isArchived: boolean;
  sortOrder: number;
};

type Rule = {
  id: string;
  matchText: string;
  categoryId: string;
  priority: number;
  category: {
    id: string;
    name: string;
    type: string;
    icon: string | null;
    color: string | null;
  };
};

type CategoriesPageProps = {
  categories: Category[];
  rules: Rule[];
};

type Tab = "categories" | "rules";

export function CategoriesPage({ categories, rules }: CategoriesPageProps) {
  const [activeTab, setActiveTab] = useState<Tab>("categories");

  return (
    <div>
      {/* Tab bar */}
      <div className="flex border-b border-border mb-6">
        {(["categories", "rules"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-4 py-2 text-sm font-medium capitalize transition-colors",
              activeTab === tab
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "categories" && (
        <CategoryList categories={categories} />
      )}
      {activeTab === "rules" && (
        <RuleList initialRules={rules} categories={categories} />
      )}
    </div>
  );
}
