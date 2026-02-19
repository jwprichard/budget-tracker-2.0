"use client";

/**
 * RuleForm Component
 *
 * Form for creating or editing a categorization rule.
 * Includes matchText input and category selector with CategoryBadge previews.
 */

import { useState } from "react";
import { createRule, updateRule } from "../actions";
import { toast } from "sonner";
import { CategoryBadge } from "./category-badge";

type Category = {
  id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
};

type Rule = {
  id: string;
  matchText: string;
  categoryId: string;
};

type RuleFormProps = {
  mode: "create" | "edit";
  rule?: Rule;
  categories: Category[];
  onClose: () => void;
};

export function RuleForm({ mode, rule, categories, onClose }: RuleFormProps) {
  const [matchText, setMatchText] = useState(rule?.matchText ?? "");
  const [categoryId, setCategoryId] = useState(rule?.categoryId ?? "");
  const [loading, setLoading] = useState(false);

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let result;

      if (mode === "create") {
        result = await createRule({ matchText: matchText.trim(), categoryId });
      } else {
        result = await updateRule({
          id: rule!.id,
          matchText: matchText.trim(),
          categoryId,
        });
      }

      if (result.success) {
        toast.success(mode === "create" ? "Rule created" : "Rule updated");
        onClose();
      } else {
        toast.error(result.error ?? "Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background border rounded-lg p-4 mt-2">
      <h3 className="text-sm font-semibold mb-3">
        {mode === "create" ? "New Rule" : "Edit Rule"}
      </h3>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Match text */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Match Text
          </label>
          <input
            type="text"
            value={matchText}
            onChange={(e) => setMatchText(e.target.value)}
            placeholder="e.g. Countdown"
            maxLength={100}
            required
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Matches if merchant name contains this text (case-insensitive)
          </p>
        </div>

        {/* Category selector */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Assign Category
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="" disabled>
              Select a category...
            </option>
            {expenseCategories.length > 0 && (
              <optgroup label="Expense">
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon ? `${c.icon} ` : ""}
                    {c.name}
                  </option>
                ))}
              </optgroup>
            )}
            {incomeCategories.length > 0 && (
              <optgroup label="Income">
                {incomeCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon ? `${c.icon} ` : ""}
                    {c.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          {/* Preview selected category badge */}
          {categoryId && (
            <div className="mt-2">
              {(() => {
                const selected = categories.find((c) => c.id === categoryId);
                return selected ? (
                  <CategoryBadge category={selected} size="sm" />
                ) : null;
              })()}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={loading || !matchText.trim() || !categoryId}
            className="px-3 py-1.5 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? "Saving..." : mode === "create" ? "Create" : "Save"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-sm font-medium border border-border rounded-md hover:bg-muted"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
