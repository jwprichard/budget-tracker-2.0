"use client";

/**
 * CategoryList Component
 *
 * Displays categories in two sections: Expense Categories and Income Categories.
 * Default categories show a lock icon and cannot be edited or archived.
 * Custom categories support inline edit and archive (with confirmation).
 */

import { useState } from "react";
import { Pencil, Archive, Lock, Plus } from "lucide-react";
import { CategoryBadge } from "./category-badge";
import { CategoryForm } from "./category-form";
import { archiveCategory } from "../actions";
import { toast } from "sonner";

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

type CategoryListProps = {
  categories: Category[];
};

type EditState = { type: "edit"; categoryId: string } | { type: "create"; forType: "expense" | "income" } | null;

function CategorySection({
  title,
  categories,
  sectionType,
  editState,
  onStartEdit,
  onStartCreate,
  onCloseForm,
}: {
  title: string;
  categories: Category[];
  sectionType: "expense" | "income";
  editState: EditState;
  onStartEdit: (id: string) => void;
  onStartCreate: (type: "expense" | "income") => void;
  onCloseForm: () => void;
}) {
  const handleArchive = async (category: Category) => {
    const confirmed = window.confirm(
      `Archiving will remove this category from all transactions. Continue?`
    );
    if (!confirmed) return;

    const result = await archiveCategory(category.id);
    if (result.success) {
      toast.success(`"${category.name}" archived`);
    } else {
      toast.error(result.error ?? "Failed to archive category");
    }
  };

  return (
    <div className="mb-8">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
        {title}
      </h2>

      <div className="space-y-1">
        {categories.map((category) => (
          <div key={category.id}>
            <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 group">
              <CategoryBadge category={category} />

              <div className="flex items-center gap-1">
                {category.isDefault ? (
                  <span
                    title="Default category — cannot be edited"
                    className="text-muted-foreground/50 p-1"
                  >
                    <Lock className="h-3.5 w-3.5" />
                  </span>
                ) : (
                  <>
                    <button
                      onClick={() => onStartEdit(category.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-opacity"
                      title="Edit category"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleArchive(category)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-destructive hover:bg-muted transition-opacity"
                      title="Archive category"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Inline edit form */}
            {editState?.type === "edit" && editState.categoryId === category.id && (
              <CategoryForm
                mode="edit"
                category={category}
                onClose={onCloseForm}
              />
            )}
          </div>
        ))}
      </div>

      {/* Create new category form */}
      {editState?.type === "create" && editState.forType === sectionType && (
        <CategoryForm
          mode="create"
          defaultType={sectionType}
          onClose={onCloseForm}
        />
      )}

      {/* Add category button */}
      {editState?.type !== "create" || editState.forType !== sectionType ? (
        <button
          onClick={() => onStartCreate(sectionType)}
          className="mt-2 flex items-center gap-1.5 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground border border-dashed border-border rounded-lg hover:border-border/80 hover:bg-muted/30 transition-colors w-full"
        >
          <Plus className="h-3.5 w-3.5" />
          Add {sectionType} category
        </button>
      ) : null}
    </div>
  );
}

export function CategoryList({ categories }: CategoryListProps) {
  const [editState, setEditState] = useState<EditState>(null);

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  return (
    <div>
      <CategorySection
        title="Expense Categories"
        categories={expenseCategories}
        sectionType="expense"
        editState={editState}
        onStartEdit={(id) => setEditState({ type: "edit", categoryId: id })}
        onStartCreate={(type) => setEditState({ type: "create", forType: type })}
        onCloseForm={() => setEditState(null)}
      />
      <CategorySection
        title="Income Categories"
        categories={incomeCategories}
        sectionType="income"
        editState={editState}
        onStartEdit={(id) => setEditState({ type: "edit", categoryId: id })}
        onStartCreate={(type) => setEditState({ type: "create", forType: type })}
        onCloseForm={() => setEditState(null)}
      />
    </div>
  );
}
