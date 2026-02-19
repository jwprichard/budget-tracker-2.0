"use client";

/**
 * CategoryForm Component
 *
 * Form for creating or editing a custom category.
 * Handles name, type (create only), emoji icon, and hex color.
 */

import { useState } from "react";
import { createCategory, editCategory } from "../actions";
import { toast } from "sonner";

type Category = {
  id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
};

type CategoryFormProps = {
  mode: "create" | "edit";
  category?: Category;
  defaultType?: "expense" | "income";
  onClose: () => void;
};

export function CategoryForm({
  mode,
  category,
  defaultType = "expense",
  onClose,
}: CategoryFormProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [type, setType] = useState<"expense" | "income">(
    mode === "edit" ? (category?.type as "expense" | "income") : defaultType
  );
  const [icon, setIcon] = useState(category?.icon ?? "");
  const [color, setColor] = useState(category?.color ?? "#6366f1");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let result;

      if (mode === "create") {
        result = await createCategory({
          name: name.trim(),
          type,
          icon: icon.trim() || undefined,
          color,
        });
      } else {
        result = await editCategory({
          id: category!.id,
          name: name.trim(),
          icon: icon.trim() || undefined,
          color,
        });
      }

      if (result.success) {
        toast.success(
          mode === "create" ? "Category created" : "Category updated"
        );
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
        {mode === "create" ? "New Category" : "Edit Category"}
      </h3>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Name */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hobbies"
            maxLength={50}
            required
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Type — only shown in create mode */}
        {mode === "create" && (
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Type
            </label>
            <div className="flex gap-3">
              {(["expense", "income"] as const).map((t) => (
                <label key={t} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="type"
                    value={t}
                    checked={type === t}
                    onChange={() => setType(t)}
                    className="accent-primary"
                  />
                  <span className="text-sm capitalize">{t}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Emoji icon */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Emoji Icon
          </label>
          <input
            type="text"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="e.g. 🎮"
            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Color */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-8 w-12 cursor-pointer rounded border border-border bg-background p-0.5"
            />
            <span className="text-xs text-muted-foreground font-mono">{color}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={loading || !name.trim()}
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
