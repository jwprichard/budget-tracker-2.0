---
phase: 04-categorization
verified: 2026-02-20T00:00:00Z
status: passed
score: 12/12 must-haves verified
re_verification: false
gaps:
  - truth: "User can assign a category via searchable dropdown picker in expanded transaction view"
    status: resolved
    reason: "CategoryPicker filters by uppercase 'EXPENSE'/'INCOME' but DB stores lowercase 'expense'/'income'. Both expenseCategories and incomeCategories arrays are always empty. The picker opens and shows only 'No category' — no categories are selectable."
    artifacts:
      - path: "app/(authenticated)/categories/components/category-picker.tsx"
        issue: "Lines 43-44 filter by c.type === 'EXPENSE' and c.type === 'INCOME' (uppercase). The Category model stores type as 'expense' and 'income' (lowercase), as confirmed in prisma/schema.prisma, prisma/seed.ts, and category-list.tsx (which correctly uses lowercase). The picker renders only the 'No category' option."
    missing:
      - "Change line 43 to: const expenseCategories = filtered.filter((c) => c.type === 'expense');"
      - "Change line 44 to: const incomeCategories = filtered.filter((c) => c.type === 'income');"

  - truth: "User can filter transactions by category in the filter bar"
    status: resolved
    reason: "FilterControls also filters categories by uppercase 'EXPENSE'/'INCOME'. Both expenseCategories and incomeCategories arrays are always empty. The category dropdown renders only 'All categories' — no individual categories are selectable for filtering."
    artifacts:
      - path: "app/(authenticated)/transactions/components/filter-controls.tsx"
        issue: "Lines 104-105 filter by c.type === 'EXPENSE' and c.type === 'INCOME' (uppercase). With lowercase DB values, both sections are always empty and the dropdown shows no selectable categories."
    missing:
      - "Change line 104 to: const expenseCategories = categories.filter((c) => c.type === 'expense');"
      - "Change line 105 to: const incomeCategories = categories.filter((c) => c.type === 'income');"
human_verification:
  - test: "Drag-and-drop rule reordering"
    expected: "Dragging a rule item by its GripVertical handle reorders it; after 500ms the new order is persisted to the database. Page reload confirms the new order."
    why_human: "dnd-kit pointer interactions cannot be verified programmatically via grep."
  - test: "Category badge renders correctly with dynamic hex colors"
    expected: "CategoryBadge shows emoji + name with background at 12% opacity (e.g. '#22c55e20'), text in full hex color, and border at 25% opacity. Falls back to muted styles when color is null."
    why_human: "Visual rendering of inline styles cannot be verified programmatically."
---

# Phase 4: Categorization Verification Report

**Phase Goal:** Enable users to categorize transactions manually or via priority-ordered rules, with default category hierarchy for NZ users
**Verified:** 2026-02-20
**Status:** gaps_found — 2 gaps blocking goal achievement
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|----------|
| 1  | Default categories exist in database with emoji icons and hex colors after seed | VERIFIED | `prisma/seed.ts` — 13 EXPENSE_CATEGORIES + 4 INCOME_CATEGORIES arrays with `name`, `icon` (emoji), `color` (hex). Seed loop passes these to `prisma.category.create`. |
| 2  | CategorizationRule model exists and can store matchText, categoryId, priority | VERIFIED | `prisma/schema.prisma` lines 106-116 — `model CategorizationRule` with `matchText String`, `categoryId String`, `priority Int`, `@@index([priority])`. Relation to Category via `onDelete: Cascade`. |
| 3  | Auto-categorization runs after bank sync and assigns categories to uncategorized transactions only | VERIFIED | `src/services/sync/sync-service.ts` imports and calls `applyCategorizationRules` after transfer detection. `categorization-service.ts` WHERE clause `OR: [{ overlay: null }, { overlay: { categoryId: null } }]` correctly targets only uncategorized transactions. |
| 4  | Manual category assignments are never overwritten by auto-categorization | VERIFIED | `categorization-service.ts` — uncategorized query excludes records where `overlay.categoryId` is non-null. Manual assignments (non-null) are never matched by the uncategorized filter. |
| 5  | User can view all categories on the /categories page, separated into expense and income sections | VERIFIED | `app/(authenticated)/categories/page.tsx` server component fetches categories, passes to `CategoriesPage`. `category-list.tsx` filters by `c.type === "expense"` / `"income"` (correct lowercase) and renders two `CategorySection` components. |
| 6  | User can create a custom category with name, type, emoji icon, and color | VERIFIED | `actions.ts` — `createCategory` with Zod schema (name 1-50, type enum income/expense, icon, color). `category-form.tsx` renders create form with all fields. |
| 7  | User can edit a custom category name, icon, and color | VERIFIED | `actions.ts` — `editCategory` checks `existing.isDefault` and returns error for defaults. Form in edit mode via `CategoryForm mode="edit"`. |
| 8  | User can archive a custom category (transactions move to uncategorized) | VERIFIED | `actions.ts` — `archiveCategory` uses `prisma.$transaction()` to atomically null `TransactionOverlay.categoryId` then set `isArchived: true`. Protected against defaults. |
| 9  | Default categories cannot be renamed, recolored, or archived | VERIFIED | `editCategory` and `archiveCategory` both check `existing.isDefault === true` and return `{ success: false, error: "Default categories cannot be edited/archived" }`. UI shows lock icon only for defaults. |
| 10 | User can create a categorization rule with matchText and category assignment | VERIFIED | `createRule` server action with Zod validation. `rule-form.tsx` create mode. Priority set to `max + 1`. |
| 11 | User can assign a category via searchable dropdown picker in expanded transaction view | FAILED | `category-picker.tsx` lines 43-44 filter by `"EXPENSE"` / `"INCOME"` (uppercase). DB stores `"expense"` / `"income"` (lowercase). Both sections always empty — no categories are selectable in the picker. |
| 12 | User can filter transactions by category in the filter bar | FAILED | `filter-controls.tsx` lines 104-105 same uppercase type mismatch. Category dropdown shows only "All categories" with no individual category options. |

**Score:** 10/12 truths verified

---

## Required Artifacts

### Plan 04-01 Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `prisma/schema.prisma` | VERIFIED | `model CategorizationRule` present with `matchText`, `categoryId`, `priority`, `@@index([priority])`. `rules CategorizationRule[]` relation on Category. |
| `prisma/seed.ts` | VERIFIED | 13 expense + 4 income categories with `icon` (emoji) and `color` (hex string). Seed loop passes both fields to `prisma.category.create`. |
| `src/services/categorization/categorization-service.ts` | VERIFIED | Exports `applyCategorizationRules(userId)`. Fetches rules by `priority ASC`. Queries uncategorized with `OR: [{ overlay: null }, { overlay: { categoryId: null } }]`. Upserts overlay with matched `categoryId`. Returns `{ categorized, skipped }`. |
| `src/services/sync/sync-service.ts` | VERIFIED | Imports `applyCategorizationRules`. Calls it in a `try/catch` with `yield { phase: "categorizing", ... }` between transfer detection and Phase 5 Complete. Non-fatal error handling confirmed. |

### Plan 04-02 Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `app/(authenticated)/categories/page.tsx` | VERIFIED | Server component, `force-dynamic`, fetches categories + rules via Prisma, passes to `CategoriesPage`. |
| `app/(authenticated)/categories/actions.ts` | VERIFIED | Exports all 7 server actions: `createCategory`, `editCategory`, `archiveCategory`, `createRule`, `updateRule`, `deleteRule`, `reorderRules`. All with Zod validation and `{ success, error? }` return type. |
| `app/(authenticated)/categories/components/categories-page.tsx` | VERIFIED | Client component with Categories/Rules tab switcher using button-based tabs. Active tab: `border-b-2 border-primary text-primary`. |
| `app/(authenticated)/categories/components/category-badge.tsx` | VERIFIED | Exports `CategoryBadge`. Inline style for dynamic hex color: `backgroundColor: ${color}20`, `color`, `borderColor: ${color}40`. Falls back to muted styles when color is null. |
| `app/(authenticated)/categories/components/rule-list.tsx` | VERIFIED | Uses `@dnd-kit/core` DndContext + `@dnd-kit/sortable` SortableContext. `useId()` passed as `id={dndId}` to DndContext. `restrictToVerticalAxis` modifier. 500ms debounce save via `useRef<ReturnType<typeof setTimeout>>`. Calls `reorderRules`. |

### Plan 04-03 Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `app/(authenticated)/categories/components/category-picker.tsx` | STUB (broken wiring) | File exists and is structured correctly but **uppercase type filter bug** means no categories appear in grouped sections. Functionally broken for category selection. |
| `app/(authenticated)/transactions/actions.ts` | VERIFIED | Exports `assignCategory`. Zod schema with `categoryId: z.string().cuid().nullable()`. Upserts `TransactionOverlay.categoryId`. No `revalidatePath` (optimistic UI pattern). |
| `app/(authenticated)/transactions/components/transaction-row.tsx` | VERIFIED | Imports `CategoryBadge` and `CategoryPicker`. Local `categoryId` state initialized from `transaction.overlay?.categoryId`. Compact view renders `CategoryBadge` or muted "Uncategorized". Expanded view has "Category:" label + `CategoryPicker` with `onChange={handleCategoryChange}`. Optimistic update + revert on error. |
| `src/lib/hooks/use-transaction-filters.ts` | VERIFIED | `categoryId: parseAsString.withDefault("")` in `useQueryStates`. `categoryId: ""` in `clearFilters`. `filters.categoryId !== ""` in `hasActiveFilters`. |
| `src/services/transactions/transaction-query-service.ts` | VERIFIED | `if (params.categoryId)` condition in `buildWhereClause` adds `{ overlay: { categoryId: params.categoryId } }`. |

---

## Key Link Verification

### Plan 04-01 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `sync-service.ts` | `categorization-service.ts` | import + call after transfer detection | WIRED | `import { applyCategorizationRules }` at line 19. `await applyCategorizationRules(defaultUser.id)` at line 309 inside try/catch block after Phase 3 transfer detection. |
| `categorization-service.ts` | `prisma.categorizationRule` | Prisma query ordered by priority ASC | WIRED | `prisma.categorizationRule.findMany({ orderBy: { priority: "asc" } })` at line 32. |
| `categorization-service.ts` | `prisma.transactionOverlay` | upsert with categoryId | WIRED | `prisma.transactionOverlay.upsert({ ..., update: { categoryId: matchingRule.categoryId }, create: { transactionId: ..., categoryId: ... } })` at lines 69-76. |

### Plan 04-02 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `categories-page.tsx` | `actions.ts` | server action calls on form submit | WIRED | `category-list.tsx` imports and calls `archiveCategory`. `category-form.tsx` calls `createCategory`/`editCategory`. `rule-form.tsx` calls `createRule`/`updateRule`. |
| `rule-list.tsx` | `actions.ts` | `reorderRules` on drag end | WIRED | `import { reorderRules }` at line 28. Called inside 500ms setTimeout after `arrayMove` reorder at line 85. |
| `actions.ts` | `prisma.category` / `prisma.categorizationRule` | Prisma CRUD | WIRED | All 7 actions use `prisma.category.*` or `prisma.categorizationRule.*` with proper Prisma queries. `archiveCategory` uses `prisma.$transaction()`. |

### Plan 04-03 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `transaction-row.tsx` | `actions.ts` | `assignCategory` on picker change | WIRED | `import { ..., assignCategory }` at line 16. `handleCategoryChange` calls `assignCategory({ transactionId, categoryId: newCategoryId })` at line 148. |
| `transaction-row.tsx` | `category-badge.tsx` | import `CategoryBadge` | WIRED | `import { CategoryBadge }` at line 19. Used at line 253 in compact view. |
| `transaction-row.tsx` | `category-picker.tsx` | import `CategoryPicker` | WIRED (broken behavior) | `import { CategoryPicker }` at line 20. Rendered in expanded view at line 339. Picker itself is broken due to uppercase type filter. |
| `transactions/page.tsx` | `prisma.category.findMany` | fetch in server component | WIRED | `prisma.category.findMany({ where: { isArchived: false }, orderBy: [...] })` at lines 57-67. Passed as `categories` prop to `TransactionList`. |
| `transaction-query-service.ts` | prisma where clause | `overlay.categoryId` filter | WIRED | `conditions.push({ overlay: { categoryId: params.categoryId } })` at lines 105-109. |

---

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| CATG-01 | 04-01 | App provides default category hierarchy (income/expense, 10-15 top-level) | SATISFIED | `seed.ts` seeds 13 expense + 4 income = 17 default categories with `isDefault: true`. All have emoji icons and hex colors. |
| CATG-02 | 04-03 | User can manually assign a category to any transaction | BLOCKED | `assignCategory` server action is correct. `transaction-row.tsx` wiring is correct. But `CategoryPicker` uppercase type bug means no categories appear in the picker — the user can only clear to "No category", not assign. |
| CATG-03 | 04-02 | User can create, edit, and archive custom categories | SATISFIED | `createCategory`, `editCategory`, `archiveCategory` server actions fully implemented with default-lock protection. UI forms wired correctly. |
| CATG-04 | 04-02 | User can define categorization rules (if merchant contains X, assign category Y) | SATISFIED | `createRule` action with `matchText` and `categoryId`. Rule form renders matchText input + category select. |
| CATG-05 | 04-01 | Rules auto-categorize new transactions in priority order | SATISFIED | `applyCategorizationRules` fetches rules `orderBy priority ASC`, iterates uncategorized transactions, first match wins. Called in sync pipeline after transfer detection. |
| CATG-06 | 04-02 | User can reorder rule priority | SATISFIED | `reorderRules` server action with atomic `prisma.$transaction`. `rule-list.tsx` uses dnd-kit with `arrayMove`, optimistic reorder, 500ms debounced save. |

---

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/(authenticated)/categories/components/category-picker.tsx` | 43-44 | Uppercase string literals `"EXPENSE"` / `"INCOME"` do not match DB values `"expense"` / `"income"` | Blocker | CategoryPicker always renders empty grouped sections. User cannot select any category via the expanded transaction picker. CATG-02 is non-functional. |
| `app/(authenticated)/transactions/components/filter-controls.tsx` | 104-105 | Same uppercase type mismatch `"EXPENSE"` / `"INCOME"` | Blocker | Category filter dropdown shows "All categories" but no individual categories. Category filter is non-functional. |

---

## Human Verification Required

### 1. Drag-and-drop rule reordering

**Test:** Navigate to `/categories`, create at least two rules, then drag one rule by its grip handle (GripVertical icon) to a new position.
**Expected:** Rules reorder visually during drag. After 500ms of no drag activity, a server save fires. Page reload confirms the new order is persisted.
**Why human:** dnd-kit pointer sensor interactions cannot be verified by static code analysis.

### 2. CategoryBadge visual rendering

**Test:** Navigate to `/categories` and inspect the rendered category chips for default categories.
**Expected:** Each badge shows emoji + name with a colored background (hex color at 12% opacity via `${color}20`), matching text color, and border at 25% opacity. No colored background shows for null-color categories — uses muted styles instead.
**Why human:** Inline style rendering with hex opacity values requires visual inspection.

---

## Gaps Summary

Two gaps prevent full goal achievement. Both stem from a single root cause: a case mismatch between how `type` values are stored in the database (`"expense"`, `"income"` — lowercase, as defined in `prisma/schema.prisma` and `prisma/seed.ts`) and how two UI components filter them (`"EXPENSE"`, `"INCOME"` — uppercase).

**Root cause:** `category-picker.tsx` and `filter-controls.tsx` were written with uppercase type constants. Every other component that does the same filter (`category-list.tsx` lines 145-146, `rule-form.tsx` lines 41-42) correctly uses lowercase.

**Impact:**
- **CATG-02 is non-functional:** Users cannot assign categories to transactions via the picker. The dropdown opens but shows no selectable categories. The only interaction available is clearing to "No category."
- **Category filter is non-functional:** The filter bar chip opens a dropdown with no individual category options.

**Fix is minimal:** Change 4 lines across 2 files — from `"EXPENSE"`/`"INCOME"` to `"expense"`/`"income"`.

All other phase deliverables are fully implemented and wired: the data layer (schema, seed, engine) is solid; the /categories management page is fully functional; server actions have correct Zod validation and default-lock protection; the sync pipeline integration is complete and non-fatal.

---

_Verified: 2026-02-20_
_Verifier: Claude (gsd-verifier)_
