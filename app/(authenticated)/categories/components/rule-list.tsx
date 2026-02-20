"use client";

/**
 * RuleList Component
 *
 * Drag-and-drop sortable list of categorization rules using @dnd-kit/sortable.
 * Optimistically reorders rules locally, then persists to DB via reorderRules action.
 * Debounces the save to avoid rapid-fire server calls during drag.
 */

import { useState, useId, useRef, useEffect } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { Plus } from "lucide-react";
import { SortableRuleItem } from "./rule-item";
import { RuleForm } from "./rule-form";
import { reorderRules } from "../actions";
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

type RuleListProps = {
  initialRules: Rule[];
  categories: Category[];
};

export function RuleList({ initialRules, categories }: RuleListProps) {
  const [rules, setRules] = useState(initialRules);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Sync local state when server re-renders with fresh initialRules after revalidatePath
  useEffect(() => {
    setRules(initialRules);
  }, [initialRules]);

  const dndId = useId();
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = rules.findIndex((r) => r.id === active.id);
    const newIndex = rules.findIndex((r) => r.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Optimistic reorder
    const reordered = arrayMove(rules, oldIndex, newIndex);
    setRules(reordered);

    // Debounce save — only save after 500ms of no drag activity
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      const updates = reordered.map((rule, index) => ({
        id: rule.id,
        priority: index,
      }));

      const result = await reorderRules(updates);
      if (!result.success) {
        toast.error(result.error ?? "Failed to save rule order");
        // Revert on error
        setRules(initialRules);
      }
    }, 500);
  };

  return (
    <div>
      {/* Add rule button */}
      <div className="mb-4">
        {showCreateForm ? (
          <RuleForm
            mode="create"
            categories={categories}
            onClose={() => setShowCreateForm(false)}
          />
        ) : (
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground border border-dashed border-border rounded-lg hover:border-border/80 hover:bg-muted/30 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Rule
          </button>
        )}
      </div>

      {/* Rules list */}
      {rules.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-sm">No rules yet.</p>
          <p className="text-sm">
            Create a rule to auto-categorize transactions.
          </p>
        </div>
      ) : (
        <DndContext
          id={dndId}
          sensors={sensors}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={rules.map((r) => r.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {rules.map((rule) => (
                <SortableRuleItem
                  key={rule.id}
                  rule={rule}
                  categories={categories}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Priority note */}
      {rules.length > 1 && (
        <p className="text-xs text-muted-foreground mt-4">
          Rules are applied top-to-bottom. The first matching rule wins.
          Drag to reorder priority.
        </p>
      )}
    </div>
  );
}
