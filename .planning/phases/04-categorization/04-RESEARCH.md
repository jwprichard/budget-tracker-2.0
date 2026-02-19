# Phase 4: Categorization - Research

**Researched:** 2026-02-20
**Domain:** Transaction categorization — category management, manual assignment, rule engine, drag-and-drop priority, auto-categorization
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Category hierarchy & defaults
- Flat list (one level, no nesting/subcategories)
- Separate lists for expense and income categories (not unified)
- Practical NZ default set (~12-15 categories) covering common spending patterns
- Each category has a color + emoji icon for visual scanning
- Default categories are locked (cannot rename, recolor, or archive them)
- Users create custom categories alongside defaults
- Custom categories can be archived but not permanently deleted
- Archiving a category moves its transactions to uncategorized (null)
- Uncategorized = null (no explicit "Uncategorized" category entity)

#### Manual categorization UX
- Category assigned in the expanded detail view (not inline in collapsed row)
- Searchable dropdown picker for category selection (type to filter)
- Category badge (colored chip with emoji) shown on collapsed transaction row for visual scanning
- No bulk categorization — one transaction at a time; rules handle patterns
- No "create rule from this transaction" shortcut — rules managed from dedicated page

#### Rule creation & management
- Rules managed from the dedicated Categories page (already in nav)
- Matching criteria: merchant name contains (case-insensitive text match)
- Single condition per rule (no compound conditions like merchant + amount)
- Drag-and-drop to reorder rule priority
- Each rule maps a text match to a category assignment

#### Auto-categorization behavior
- Runs automatically after each bank sync completes
- Only applies to uncategorized transactions (manual categorization always wins)
- When multiple rules match, highest priority rule wins (first match in drag-ordered list)
- No visual indicator distinguishing auto-categorized vs manually categorized transactions

### Claude's Discretion
- Exact default NZ category list (names, emojis, colors) within the ~12-15 range
- Categories page layout and tab/section structure
- Searchable dropdown component implementation
- Drag-and-drop library choice
- Rule creation form design
- How auto-categorization integrates with the existing sync pipeline

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| CATG-01 | App provides default category hierarchy (income/expense, 10-15 top-level) | Schema already has `Category` model with `isDefault`, `type`, `icon`, `color`. Seed script already creates categories. Needs emoji + color added to seed; schema `parentId` column exists but unused (flat list). |
| CATG-02 | User can manually assign a category to any transaction | `TransactionOverlay.categoryId` field already exists pointing to `Category`. Needs category picker UI in expanded transaction row + `assignCategory` server action. |
| CATG-03 | User can create, edit, and archive custom categories | Needs Categories page (`/categories` route placeholder in nav). CRUD via server actions. `isArchived` and `isDefault` fields already in schema. Archive sets `isArchived=true` + nulls `categoryId` on all overlays. |
| CATG-04 | User can define categorization rules (if merchant contains X, assign category Y) | `CategorizationRule` model does NOT exist in schema — must be added via migration. Rule: `matchText`, `categoryId`, `priority` (sortOrder). |
| CATG-05 | Rules auto-categorize new transactions in priority order | Service `applyCategorizationRules(userId)` — query rules ordered by priority, for each uncategorized transaction test `merchant.toLowerCase().includes(rule.matchText.toLowerCase())`, upsert overlay. Hook into `sync-service.ts` after transfer detection. |
| CATG-06 | User can reorder rule priority | Drag-and-drop on rules list (dnd-kit). On drag end, batch-update `priority` field via server action. |
</phase_requirements>

---

## Summary

Phase 4 adds the categorization layer to an already-working transaction system. The Prisma schema has the `Category` model, `TransactionOverlay.categoryId`, and the `isDefault`/`isArchived` flags already defined — but there is no `CategorizationRule` model. A migration is required to add it. The seed file already creates categories but lacks emoji icons and colors; the seed must be updated.

The three technical sub-systems to build are: (1) the Categories page with category management UI and rule management UI; (2) category assignment in the expanded transaction row; and (3) the auto-categorization engine that hooks into the existing sync pipeline. The sync service already has a "Phase 3: Transfer Detection" step and a "Phase 4: Complete" yield — the categorization engine slots in as a new Phase 4 step between them.

For drag-and-drop reordering, use `@dnd-kit/core` + `@dnd-kit/sortable`. This is the current standard for React drag-and-drop (react-beautiful-dnd was archived in August 2025). The dnd-kit peer dependency is `react >=16.8.0`, which is fully compatible with the project's React 19. For the searchable category picker, build a custom combobox using React state and Tailwind — consistent with how the project builds all UI primitives (no component libraries in use).

**Primary recommendation:** Add `CategorizationRule` Prisma model, update seed with emoji/color, build the Categories page with two tabs (Categories / Rules), add the category picker to `TransactionRow`, and hook `applyCategorizationRules` into `sync-service.ts` after transfer detection.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@dnd-kit/core` | 6.3.1 | Drag-and-drop context, sensors, events | Industry standard since react-beautiful-dnd was deprecated/archived Aug 2025. Peer deps: react >=16.8.0. |
| `@dnd-kit/sortable` | 10.0.0 | Sortable list preset (`useSortable`, `SortableContext`, `arrayMove`, `verticalListSortingStrategy`) | Built on top of core; handles all sortable list math. |
| Prisma (already installed) | 6.1.0 | New `CategorizationRule` migration | Already in project. |
| Next.js Server Actions (already used) | 15.1.0 | Category CRUD + rule CRUD + assign category | Already used for `updateTransactionNotes` pattern. Match it. |
| Zod (already installed) | 3.23.8 | Input validation for all new server actions | Already used in `actions.ts` for every action. |
| `revalidatePath` (Next.js built-in) | — | Invalidate categories page and transaction list after mutations | Required for server component cache refresh after server actions. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@dnd-kit/modifiers` | 9.0.0 | Restrict drag axis to vertical only | Use `restrictToVerticalAxis` to keep rule reorder clean. |
| lucide-react (already installed) | 0.574.0 | Icons for category management UI | Grip/drag handle icon (`GripVertical`), Plus, Pencil, Archive, Check. |
| sonner (already installed) | 2.0.7 | Toast notifications on save/archive | Already used in `transaction-row.tsx`. |
| clsx + tailwind-merge (already installed) | — | Conditional classes for category badge colors | Already used everywhere. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@dnd-kit/sortable` | `@hello-pangea/dnd` | hello-pangea/dnd is a react-beautiful-dnd fork with React 18+ support. Slightly more familiar to ex-react-beautiful-dnd users but larger bundle. dnd-kit is more flexible and actively developed. |
| Custom combobox | headlessui Combobox | headlessui not in project; adding a new library for one dropdown is not worth it. Custom combobox is ~50 lines with the project's existing Tailwind patterns. |
| Custom combobox | cmdk | cmdk is primarily a command palette; overkill for a category picker. |

**Installation (new packages only):**
```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/modifiers
```

---

## What Already Exists in the Codebase

This section is critical for the planner. Do NOT rebuild things that exist.

### Schema (prisma/schema.prisma)
- `Category` model — fully formed: `id`, `name`, `type` (income/expense), `icon`, `color`, `isDefault`, `isArchived`, `sortOrder`, `parentId` (ignore — flat list), `createdAt`, `updatedAt`
- `TransactionOverlay.categoryId String?` — already wired to `Category` with `onDelete: SetNull`
- Index: `@@index([categoryId])` already exists on `TransactionOverlay`
- **MISSING**: `CategorizationRule` model — must be added

### Seed (prisma/seed.ts)
- Already creates expense categories: Groceries, Transport, Dining, Utilities, Rent/Mortgage, Insurance, Subscriptions, Entertainment, Health, Shopping, Education, Gifts (12 expense)
- Already creates income categories: Salary, Interest, Refunds, Other Income (4 income)
- Categories created WITHOUT emoji (`icon`) or color (`color`) — seed must be updated
- Seed creates categories with `isDefault: true` ✓

### Transaction UI (app/(authenticated)/transactions/)
- `TransactionRow` compact view: already renders a `"Uncategorized"` placeholder badge (line 207) — this is the exact slot for the real category badge
- `TransactionRow` expanded view: notes and transfer toggle already present — category picker goes here, following the same save-on-change pattern as notes
- Actions pattern: `updateTransactionNotes` in `actions.ts` is the exact model for `assignCategory`

### Sync Pipeline (src/services/sync/sync-service.ts)
- Transfer detection runs at line ~298 in `syncAllAccounts()` as "Phase 3"
- The `yield { phase: "complete" }` is at line ~307
- Categorization engine slots in between these two: after transfer detection, before complete

### Navigation
- `/categories` route already in `navItems` array — just needs `app/(authenticated)/categories/` page/layout created

---

## Architecture Patterns

### Recommended Project Structure
```
app/(authenticated)/categories/
├── page.tsx                        # Server component — loads categories + rules SSR
├── actions.ts                      # Server actions: createCategory, editCategory, archiveCategory, createRule, updateRule, deleteRule, reorderRules
└── components/
    ├── categories-page.tsx         # Client component — tab switcher (Categories / Rules)
    ├── category-list.tsx           # Expense + income category sections with create button
    ├── category-form.tsx           # Create/edit category form (name, emoji, color)
    ├── category-badge.tsx          # Reusable colored chip (emoji + name) — used on rows too
    ├── category-picker.tsx         # Searchable dropdown for transaction row
    ├── rule-list.tsx               # DnD sortable rule list
    ├── rule-item.tsx               # Single draggable rule row
    └── rule-form.tsx               # Create/edit rule form (matchText + category select)

src/services/categorization/
├── categorization-service.ts       # applyCategorizationRules(userId) — pure engine
└── categorization-types.ts         # CategorizationRule type, result type
```

### Pattern 1: CategorizationRule Schema
**What:** New Prisma model for text-match rules with priority ordering.
**When to use:** Required before any rule functionality can be built.

```typescript
// prisma/schema.prisma — add this model
model CategorizationRule {
  id         String    @id @default(cuid())
  matchText  String    // Case-insensitive contains match against merchant name
  categoryId String
  category   Category  @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  priority   Int       @default(0) // Lower number = higher priority (or use position order)
  createdAt  DateTime  @default(now())
  updatedAt  DateTime  @updatedAt

  @@index([priority])
}

// Also add to Category model:
model Category {
  // ... existing fields ...
  rules      CategorizationRule[]
}
```

**Priority convention:** Use integer position where 0 = highest priority. On reorder, recalculate all priorities to be 0, 1, 2... in the new order. This avoids gaps.

### Pattern 2: Category Badge Component
**What:** Reusable colored chip with emoji + category name. Used in both the transaction row (collapsed) and the categories page.
**When to use:** Anywhere a category needs visual display.

```typescript
// app/(authenticated)/categories/components/category-badge.tsx
// Source: project patterns — matches Mercury style from globals.css

type CategoryBadgeProps = {
  category: { name: string; color: string | null; icon: string | null };
  size?: 'sm' | 'default';
};

export function CategoryBadge({ category, size = 'default' }: CategoryBadgeProps) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
      style={{
        backgroundColor: category.color ? `${category.color}20` : undefined,  // 12% opacity bg
        color: category.color ?? undefined,
        borderColor: category.color ? `${category.color}40` : undefined,
        border: '1px solid',
      }}
    >
      {category.icon && <span>{category.icon}</span>}
      <span>{category.name}</span>
    </span>
  );
}
```

### Pattern 3: Category Picker (Searchable Dropdown)
**What:** Custom combobox — text input filters category list; click selects. No external library.
**When to use:** In the expanded transaction row for manual category assignment.

```typescript
// app/(authenticated)/categories/components/category-picker.tsx
"use client";
// Pattern: local state open/close, filtered list from useMemo
// Matches the FilterControls dropdown pattern already used in transactions

import { useState, useMemo, useRef, useEffect } from 'react';
import type { Category } from '@prisma/client';

export function CategoryPicker({
  categories,
  value,
  onChange,
}: {
  categories: Category[];
  value: string | null;
  onChange: (categoryId: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    if (!search) return categories;
    const q = search.toLowerCase();
    return categories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.icon?.includes(q)
    );
  }, [categories, search]);

  // Close on outside click (same pattern as FilterControls)
  // ... fixed inset-0 backdrop div

  const selected = categories.find((c) => c.id === value);

  return (
    <div className="relative">
      {/* Trigger */}
      <button onClick={() => setOpen(!open)}>
        {selected ? <CategoryBadge category={selected} /> : <span className="text-muted-foreground text-sm">Uncategorized</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute top-full left-0 mt-1 w-64 bg-background border rounded-lg shadow-lg z-40 p-2">
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full px-2 py-1 mb-2 border rounded text-sm"
              autoFocus
            />
            {/* Uncategorized option */}
            <button onClick={() => { onChange(null); setOpen(false); }}
              className="w-full text-left px-2 py-1.5 rounded text-sm text-muted-foreground hover:bg-muted">
              No category
            </button>
            {/* Expense section */}
            {/* Income section */}
            {filtered.filter(c => c.type === 'expense').map(c => (
              <button key={c.id} onClick={() => { onChange(c.id); setOpen(false); }}
                className="w-full text-left px-2 py-1.5 rounded text-sm flex items-center gap-2 hover:bg-muted">
                <CategoryBadge category={c} size="sm" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
```

### Pattern 4: Drag-and-Drop Rule Reorder (dnd-kit)
**What:** Vertical sortable list of rules. Drag handle per row. On drag end, recalculate priorities and save to server.
**When to use:** Rules management section of Categories page.

```typescript
// Source: docs.dndkit.com/presets/sortable
"use client";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';

// IMPORTANT for Next.js SSR: Pass an explicit `id` prop to DndContext to avoid
// hydration mismatch warning. The id must be stable (not Math.random()).
// Use useId() from React for a stable client-side id.

import { useId } from 'react';

function RuleList({ initialRules }: { initialRules: Rule[] }) {
  const dndId = useId();
  const [rules, setRules] = useState(initialRules);
  const sensors = useSensors(useSensor(PointerSensor));

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = rules.findIndex(r => r.id === active.id);
    const newIndex = rules.findIndex(r => r.id === over.id);
    const reordered = arrayMove(rules, oldIndex, newIndex);

    setRules(reordered); // Optimistic update

    // Persist: send new order to server action
    await reorderRules(reordered.map((r, i) => ({ id: r.id, priority: i })));
  }

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      modifiers={[restrictToVerticalAxis]}
    >
      <SortableContext items={rules.map(r => r.id)} strategy={verticalListSortingStrategy}>
        {rules.map(rule => <SortableRuleItem key={rule.id} rule={rule} />)}
      </SortableContext>
    </DndContext>
  );
}

function SortableRuleItem({ rule }: { rule: Rule }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: rule.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      {/* Drag handle: only attach listeners to grip icon, not the whole row */}
      <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-2">
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </button>
      {/* Rule content: matchText, category badge */}
    </div>
  );
}
```

### Pattern 5: Auto-Categorization Engine
**What:** Service that applies rules to uncategorized transactions. Called after sync.
**When to use:** Inserted into `sync-service.ts` after transfer detection.

```typescript
// src/services/categorization/categorization-service.ts
export async function applyCategorizationRules(userId: string): Promise<{
  categorized: number;
  skipped: number;
}> {
  // 1. Fetch all active rules ordered by priority ASC (0 = highest priority)
  const rules = await prisma.categorizationRule.findMany({
    orderBy: { priority: 'asc' },
  });

  if (rules.length === 0) return { categorized: 0, skipped: 0 };

  // 2. Find all transactions that belong to user's accounts AND are uncategorized
  //    "uncategorized" = overlay.categoryId IS NULL (or no overlay exists)
  const uncategorized = await prisma.transaction.findMany({
    where: {
      account: { userId },
      OR: [
        { overlay: null },
        { overlay: { categoryId: null } },
      ],
    },
    select: { id: true, merchant: true },
  });

  let categorized = 0;

  for (const tx of uncategorized) {
    // First matching rule wins (rules already ordered by priority)
    const matchingRule = rules.find(rule =>
      tx.merchant.toLowerCase().includes(rule.matchText.toLowerCase())
    );

    if (!matchingRule) continue;

    await prisma.transactionOverlay.upsert({
      where: { transactionId: tx.id },
      update: { categoryId: matchingRule.categoryId },
      create: { transactionId: tx.id, categoryId: matchingRule.categoryId },
    });
    categorized++;
  }

  return { categorized, skipped: uncategorized.length - categorized };
}
```

**Sync integration** — add to `sync-service.ts` after transfer detection at ~line 303:
```typescript
// === PHASE 4: Auto-categorization ===
yield { phase: "categorizing", message: "Applying categorization rules..." };
try {
  await applyCategorizationRules(defaultUser.id);
} catch (error) {
  console.error("Auto-categorization error:", error);
  // Non-fatal: log and continue
}
```

### Pattern 6: Assign Category Server Action
**What:** Server action to manually assign a category to a transaction. Upserts `TransactionOverlay.categoryId`.
**When to use:** Called from the category picker in the expanded transaction row.

```typescript
// app/(authenticated)/transactions/actions.ts — add to existing file
const assignCategorySchema = z.object({
  transactionId: z.string().cuid(),
  categoryId: z.string().cuid().nullable(),
});

export async function assignCategory(data: {
  transactionId: string;
  categoryId: string | null;
}): Promise<{ success: boolean; error?: string }> {
  const validated = assignCategorySchema.parse(data);
  await prisma.transactionOverlay.upsert({
    where: { transactionId: validated.transactionId },
    update: { categoryId: validated.categoryId },
    create: { transactionId: validated.transactionId, categoryId: validated.categoryId },
  });
  return { success: true };
}
```

### Pattern 7: NZ Default Category Set (Claude's Discretion)
**What:** 13 expense + 4 income categories with emoji icons and hex colors.
**When to use:** Update `prisma/seed.ts` and create migration seeder for production.

```typescript
const EXPENSE_CATEGORIES = [
  { name: 'Groceries',      icon: '🛒', color: '#22c55e' },  // green
  { name: 'Transport',      icon: '🚌', color: '#3b82f6' },  // blue
  { name: 'Dining Out',     icon: '🍽️', color: '#f97316' },  // orange
  { name: 'Utilities',      icon: '⚡', color: '#eab308' },  // yellow
  { name: 'Rent/Mortgage',  icon: '🏠', color: '#8b5cf6' },  // purple
  { name: 'Insurance',      icon: '🛡️', color: '#6b7280' },  // gray
  { name: 'Subscriptions',  icon: '📱', color: '#ec4899' },  // pink
  { name: 'Entertainment',  icon: '🎬', color: '#a855f7' },  // violet
  { name: 'Health',         icon: '❤️', color: '#ef4444' },  // red
  { name: 'Shopping',       icon: '🛍️', color: '#14b8a6' },  // teal
  { name: 'Education',      icon: '📚', color: '#0ea5e9' },  // sky
  { name: 'Travel',         icon: '✈️', color: '#f59e0b' },  // amber
  { name: 'Personal Care',  icon: '💆', color: '#d946ef' },  // fuchsia
];

const INCOME_CATEGORIES = [
  { name: 'Salary',         icon: '💼', color: '#22c55e' },
  { name: 'Interest',       icon: '🏦', color: '#3b82f6' },
  { name: 'Refunds',        icon: '↩️', color: '#6b7280' },
  { name: 'Other Income',   icon: '💰', color: '#eab308' },
];
```

**Rationale for NZ alignment:** Seed merchant names already include Countdown, New World, Z Energy, Auckland Transport, Sky TV, Netflix, Vodafone, Mercury Energy, Spark. These map directly to the proposed categories. "Travel" replaces the existing "Gifts" (less common as a regular expense). "Personal Care" covers pharmacy/hair/etc., common in NZ budgeting apps (PocketSmith, CashNav use similar).

### Anti-Patterns to Avoid

- **Don't create a `CategoriesContext` React context for the category list.** Load categories in server components via direct Prisma calls and pass as props. The categories list changes infrequently — no need for client-side state management.
- **Don't auto-run categorization rules on every page load.** Auto-categorization runs ONLY after bank sync, not on every transaction view.
- **Don't disable `revalidatePath` after mutations.** Every server action that modifies categories or rules must call `revalidatePath('/categories')`. Category assignments on transactions should call `revalidatePath('/transactions')` so the badge updates.
- **Don't use `parentId` on categories.** Schema has it but the decision is flat list. Leave `parentId` null on all categories.
- **Don't make `priority` a unique constraint on `CategorizationRule`.** Reordering sends a batch update; if you have a uniqueness constraint you'll hit conflicts during batch rewrite.
- **Don't use `@dnd-kit/react` (the alpha/next package at v0.3.x).** Use the stable `@dnd-kit/core` 6.3.1 + `@dnd-kit/sortable` 10.0.0.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Drag-and-drop reorder | Custom mouse/touch drag logic | `@dnd-kit/core` + `@dnd-kit/sortable` | Touch support, keyboard accessibility, pointer sensor with activation distance, SSR-safe (with id prop). Custom DnD has dozens of edge cases. |
| Array reorder after drag | Splice/index math | `arrayMove` from `@dnd-kit/sortable` | One-liner, correct immutable implementation. |
| Restrict drag to vertical only | Check clientX delta | `restrictToVerticalAxis` from `@dnd-kit/modifiers` | One modifier import, handles all cases. |
| Text matching for rules | Regex engine | `String.includes()` with `.toLowerCase()` | Decision is "contains" match only. No regex needed. Regex would be over-engineering. |
| Category badge colors | Custom CSS-in-JS | Inline `style` with hex color + opacity | No CSS variables needed; hex + opacity suffix (e.g., `#22c55e20` for bg) is simpler. |

**Key insight:** The categorization rule engine is intentionally simple (string contains, priority order). Resist the temptation to add regex support or compound conditions — that's explicitly deferred to v2.

---

## Common Pitfalls

### Pitfall 1: dnd-kit SSR Hydration Warning in Next.js
**What goes wrong:** `Warning: Prop aria-describedby did not match.` in development console.
**Why it happens:** DndContext generates random IDs on server render and client render — they don't match.
**How to avoid:** Pass an explicit stable `id` prop to `DndContext`. Use React `useId()` hook to generate a stable client-side id. `const dndId = useId(); <DndContext id={dndId} ...>`
**Warning signs:** Console warning in dev mode on first render of the rules list.

### Pitfall 2: Category Assignment Not Reflecting on Transaction List
**What goes wrong:** User assigns a category, picker closes, but the badge on the collapsed row still shows "Uncategorized".
**Why it happens:** The transaction list fetches data once (SSR + client state). A server action mutation doesn't automatically re-fetch the transaction list.
**How to avoid:** Two options: (a) keep the assigned categoryId in local state inside `TransactionRow` and render the badge from local state immediately (optimistic), OR (b) call `router.refresh()` after save. Option (a) is simpler and consistent with how notes work (local state). The `TransactionRow` should store `categoryId` as local state, update it immediately, then fire the server action — same pattern as notes.
**Warning signs:** Category picker saves (no error) but row still shows "Uncategorized".

### Pitfall 3: Archiving a Category Leaves Orphaned Overlays
**What goes wrong:** Overlay rows still have `categoryId` set to the archived category. Phase 5 reports would count archived-category transactions as categorized.
**Why it happens:** Prisma `onDelete: SetNull` only triggers on hard delete, not on `isArchived` flag updates.
**How to avoid:** The `archiveCategory` server action must explicitly null out all `TransactionOverlay.categoryId` values for the archived category in the same transaction: `prisma.$transaction([prisma.transactionOverlay.updateMany({ where: { categoryId: id }, data: { categoryId: null }}), prisma.category.update({ where: { id }, data: { isArchived: true }})])`.
**Warning signs:** Transactions assigned to archived category still showing the archived category name in the UI after refresh.

### Pitfall 4: Rule Priority Race Condition on Drag Save
**What goes wrong:** User drags quickly multiple times before save completes. Server state is inconsistent with UI state.
**Why it happens:** Each drag fires an async server action. If the second drag fires before the first save returns, the order gets corrupted.
**How to avoid:** Optimistically update the local rules array immediately on drag end. Debounce the server save (500ms). Only send the final order after the user stops dragging. The `setRules(reordered)` optimistic update happens instantly; the server call is debounced. Alternative: disable drag while saving (simpler but worse UX).
**Warning signs:** Rule order in UI doesn't match database order after rapid reordering.

### Pitfall 5: Category Filter on Transactions Page Not Wired
**What goes wrong:** TXNS-03 mentions "category" filter in the transaction filter bar. Phase 3 explicitly noted this was deferred to Phase 4.
**Why it happens:** `use-transaction-filters.ts` doesn't have a `category` filter, and `transaction-query-service.ts` doesn't filter by `overlay.categoryId`.
**How to avoid:** Phase 4 should add: (a) `categoryId` to `useTransactionFilters` nuqs state, (b) category filter chip to `FilterControls`, (c) `overlay.categoryId` filter to `buildWhereClause`. This completes the deferred part of TXNS-03.
**Warning signs:** Category filter button not present on transactions page after Phase 4.

### Pitfall 6: Default Categories Recreated on Every Migration
**What goes wrong:** Running `prisma db seed` wipes existing categories (the current seed does `deleteMany` on all categories).
**Why it happens:** Development seed is destructive by design — it calls `await prisma.category.deleteMany()`.
**How to avoid:** For production/migration seeding of default categories, create a separate idempotent seeder (upsert by name+type where `isDefault: true`) that does NOT delete all categories. The destructive dev seed is fine for development. Document clearly: `prisma db seed` is dev-only. Production category seeding happens via a dedicated migration script or a one-time idempotent seeder.
**Warning signs:** Custom user categories disappearing after a seed run.

### Pitfall 7: Auto-Categorization Overwrites Manual Assignments
**What goes wrong:** Auto-categorization engine overwrites a transaction that was manually categorized by the user.
**Why it happens:** `applyCategorizationRules` query finds transactions where `overlay.categoryId IS NULL` — but manual assignments set `categoryId` to a non-null value. This is ALREADY correctly handled by the filter `{ overlay: { categoryId: null } }`.
**How to avoid:** The where clause `OR: [{ overlay: null }, { overlay: { categoryId: null } }]` is the correct implementation. Double-check this filter is not simplified incorrectly. "Manual categorization always wins" means: only categorize if `categoryId` is currently null.
**Warning signs:** User manually assigns a category, it saves, then sync runs and overwrites it.

---

## Code Examples

### Category Badge on TransactionRow (replacing placeholder)
```typescript
// In transaction-row.tsx compact view — replaces the "Uncategorized" placeholder (line ~207)
// Source: codebase pattern

// Add local state alongside existing notes/isTransfer state:
const [categoryId, setCategoryId] = useState(transaction.overlay?.categoryId ?? null);
const [category, setCategory] = useState(/* pass categories as prop */ categories.find(c => c.id === categoryId) ?? null);

// In compact JSX (right side, below amount):
{category ? (
  <CategoryBadge category={category} />
) : (
  <div className="mt-1 px-2 py-0.5 bg-muted rounded text-xs text-muted-foreground inline-block">
    Uncategorized
  </div>
)}

// In expanded JSX (new section, after amount, before notes):
<div className="space-y-1">
  <label className="text-sm text-muted-foreground">Category</label>
  <CategoryPicker
    categories={categories}
    value={categoryId}
    onChange={async (newCategoryId) => {
      setCategoryId(newCategoryId);
      setCategory(categories.find(c => c.id === newCategoryId) ?? null);
      await assignCategory({ transactionId: transaction.id, categoryId: newCategoryId });
    }}
  />
</div>
```

**Important:** `TransactionRow` needs `categories` passed as a prop. The categories list comes from the server component (`page.tsx`) and is passed down through `TransactionList` → `TransactionRow`. This is a new prop chain.

### reorderRules Server Action
```typescript
// app/(authenticated)/categories/actions.ts
"use server";
import { revalidatePath } from 'next/cache';

const reorderRulesSchema = z.array(z.object({
  id: z.string().cuid(),
  priority: z.number().int().min(0),
}));

export async function reorderRules(
  updates: { id: string; priority: number }[]
): Promise<{ success: boolean; error?: string }> {
  const validated = reorderRulesSchema.parse(updates);
  await prisma.$transaction(
    validated.map(({ id, priority }) =>
      prisma.categorizationRule.update({ where: { id }, data: { priority } })
    )
  );
  revalidatePath('/categories');
  return { success: true };
}
```

### Category CRUD Server Action Pattern
```typescript
// app/(authenticated)/categories/actions.ts
export async function createCategory(data: {
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
}): Promise<{ success: boolean; category?: Category; error?: string }> {
  // Validate
  const validated = createCategorySchema.parse(data);
  const category = await prisma.category.create({
    data: { ...validated, isDefault: false, isArchived: false },
  });
  revalidatePath('/categories');
  revalidatePath('/transactions');  // Category picker must refresh
  return { success: true, category };
}

export async function archiveCategory(id: string): Promise<{ success: boolean; error?: string }> {
  await prisma.$transaction([
    // Null out all overlays using this category
    prisma.transactionOverlay.updateMany({
      where: { categoryId: id },
      data: { categoryId: null },
    }),
    // Mark category as archived
    prisma.category.update({
      where: { id },
      data: { isArchived: true },
    }),
  ]);
  revalidatePath('/categories');
  revalidatePath('/transactions');
  return { success: true };
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| react-beautiful-dnd for drag-and-drop | @dnd-kit/core + @dnd-kit/sortable | Aug 2025 (react-beautiful-dnd archived) | Must use dnd-kit; react-beautiful-dnd produces console warnings and is unmaintained. |
| react-beautiful-dnd with @hello-pangea/dnd fork | @dnd-kit/core + @dnd-kit/sortable | Ongoing | dnd-kit is more idiomatic for new builds; hello-pangea/dnd only makes sense for migration. |
| Emoji as unicode stored in `icon` String | Same — emoji in String field | N/A | No change needed; Postgres and Prisma handle emoji in strings fine. |

**Deprecated/outdated:**
- `react-beautiful-dnd`: GitHub repo archived Aug 18, 2025. Do not use.
- `@dnd-kit/react` v0.3.x (the `next` tag on npm): This is an experimental alpha rewrite of dnd-kit with a different API. Do NOT use this — use the stable `@dnd-kit/core` 6.3.1 packages.

---

## Open Questions

1. **Category filter on transaction list (TXNS-03 gap)**
   - What we know: TXNS-03 says "filter by account, category, or date range". Phase 3 deferred category filter to Phase 4.
   - What's unclear: Should category filter be added to the transaction filter bar as part of Phase 4, or is it acceptable to still defer?
   - Recommendation: Add it in Phase 4 since categorization is now implemented. It's a small addition (one new nuqs param, one Prisma where clause, one filter chip in `FilterControls`).

2. **Categories page loading categories for TransactionRow picker**
   - What we know: `TransactionRow` is deep in the transaction list component tree. The categories list needs to reach it.
   - What's unclear: Most efficient prop-passing strategy — thread through TransactionList → TransactionRow, or fetch from a separate API endpoint client-side?
   - Recommendation: Thread as props from `transactions/page.tsx` (server component already fetches accounts this way). Fetch categories alongside accounts in `page.tsx`, pass to `TransactionList`, which passes to each `TransactionRow`. No API call needed — categories is a small, stable list.

3. **Seed migration vs. re-seed for production**
   - What we know: Development seed is destructive. Production has no existing transactions yet (single-user local app).
   - What's unclear: Whether to create a separate migration script for default categories or rely on seed.
   - Recommendation: For this single-user local app, updating `prisma/seed.ts` is sufficient. Document that `prisma db seed` is dev-only and destructive.

---

## Sources

### Primary (HIGH confidence)
- Prisma schema read directly — `/prisma/schema.prisma` — confirmed existing fields, missing `CategorizationRule`
- Codebase read directly — `transaction-row.tsx`, `actions.ts`, `sync-service.ts`, `seed.ts` — confirmed existing patterns
- npm registry via `npm info` — `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`, `@dnd-kit/modifiers@9.0.0`, `@dnd-kit/utilities@3.2.2`
- `npm info @dnd-kit/core peerDependencies` — confirmed `react: >=16.8.0` (React 19 compatible)
- dndkit.com/introduction/installation — confirmed packages list and install commands

### Secondary (MEDIUM confidence)
- WebSearch confirmed react-beautiful-dnd archived Aug 18, 2025 (multiple sources agree)
- WebSearch + official Next.js docs confirmed `revalidatePath` pattern for server actions
- WebSearch confirmed dnd-kit SSR hydration fix: pass `id` prop to `DndContext` (issue #285, fix in v3.0.4, now standard practice)
- NZ budgeting app research (ExpenseSorted, CashNav, PocketSmith) — confirmed NZ common categories align with proposed set

### Tertiary (LOW confidence)
- NZ category naming conventions — based on NZ app research and existing seed.ts merchants, but no single authoritative source for "right" NZ category names

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — dnd-kit versions verified via npm info; React 19 compatibility verified via peer deps; all other libraries already in project
- Architecture: HIGH — based on direct codebase reading; patterns match existing project conventions
- Pitfalls: HIGH — most pitfalls derived from reading actual code (e.g., the overlay nulling issue, the SSR warning) not speculation
- NZ category names: MEDIUM — reasonable set based on research but user can adjust within the 12-15 constraint

**Research date:** 2026-02-20
**Valid until:** 2026-03-22 (30 days — dnd-kit stable, Prisma/Next.js stable)
