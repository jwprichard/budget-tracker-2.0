"use client";

/**
 * SortableRuleItem Component
 *
 * A single drag-and-drop sortable rule row using dnd-kit's useSortable.
 * Drag handle attached only to the grip icon (not the whole row).
 */

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2, ArrowRight } from "lucide-react";
import { CategoryBadge } from "./category-badge";
import { RuleForm } from "./rule-form";
import { deleteRule } from "../actions";
import { toast } from "sonner";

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
  priority: number;
  category: Category;
};

type SortableRuleItemProps = {
  rule: Rule;
  categories: Category[];
};

export function SortableRuleItem({ rule, categories }: SortableRuleItemProps) {
  const [isEditing, setIsEditing] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: rule.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete rule matching "${rule.matchText}"?`
    );
    if (!confirmed) return;

    const result = await deleteRule(rule.id);
    if (result.success) {
      toast.success("Rule deleted");
    } else {
      toast.error(result.error ?? "Failed to delete rule");
    }
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div className="flex items-center gap-2 bg-card border border-border rounded-lg p-3 hover:bg-muted/30 group">
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="text-muted-foreground/40 hover:text-muted-foreground cursor-grab active:cursor-grabbing p-0.5 touch-none"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        {/* Rule content */}
        <div className="flex-1 flex items-center gap-2 min-w-0">
          <span className="text-sm text-muted-foreground font-mono truncate">
            &ldquo;{rule.matchText}&rdquo;
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/50 flex-shrink-0" />
          <CategoryBadge category={rule.category} size="sm" />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => setIsEditing(true)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
            title="Edit rule"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleDelete}
            className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-muted"
            title="Delete rule"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline edit form */}
      {isEditing && (
        <RuleForm
          mode="edit"
          rule={rule}
          categories={categories}
          onClose={() => setIsEditing(false)}
        />
      )}
    </div>
  );
}
