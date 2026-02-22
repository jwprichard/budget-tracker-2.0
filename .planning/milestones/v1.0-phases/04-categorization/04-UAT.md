---
status: complete
phase: 04-categorization
source: 04-01-SUMMARY.md, 04-02-SUMMARY.md, 04-03-SUMMARY.md
started: 2026-02-20T12:00:00Z
updated: 2026-02-21T00:00:00Z
retest: 2026-02-21T00:00:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Default Categories Visible
expected: Navigate to /categories. You should see 13 expense categories and 4 income categories, each with an emoji icon and colored badge. Default categories should have a lock icon indicating they can't be edited or deleted.
result: issue
reported: "I can navigate to the categories but there is no pre filled data"
severity: major
retest: pass

### 2. Create Custom Category
expected: On /categories, click to create a new category. Fill in name, select type (expense/income), choose an emoji and color. Submit. The new category appears in the appropriate section without a lock icon.
result: pass

### 3. Edit Custom Category
expected: Find a custom (non-default) category and click edit. Change the name or color. Save. The category updates in the list immediately.
result: pass

### 4. Archive Custom Category
expected: Find a custom category and archive it. It disappears from the categories list. Any transactions that had this category assigned should show as uncategorized.
result: pass

### 5. Create Categorization Rule
expected: Switch to the Rules tab. Create a new rule with a merchant match text (e.g. "countdown") and assign it to a category. The rule appears at the bottom of the list.
result: issue
reported: "I can create one, but I need to refresh to see it appear"
severity: major
retest: pass

### 6. Drag-and-Drop Rule Reorder
expected: On the Rules tab, grab a rule by its grip handle and drag it to a different position. The order updates visually and persists after page reload.
result: pass

### 7. Category Badge on Transaction Row
expected: Navigate to /transactions. Each transaction row should show a colored category badge (emoji + name) if categorized, or a muted "Uncategorized" label if not.
result: pass

### 8. Assign Category via Picker
expected: Click to expand a transaction row. A CategoryPicker dropdown appears. Search for a category, select it. The badge updates immediately on the row without page reload.
result: issue
reported: "The dropdown is more of a pill since uncategorised is picked. Search works but can't scroll through categories"
severity: major
retest: pass

### 9. Clear Category Assignment
expected: Expand a categorized transaction. Open the CategoryPicker and select "No category". The badge reverts to "Uncategorized" immediately.
result: pass

### 10. Filter Transactions by Category
expected: On /transactions, open the filter controls. Select a category from the category filter chip. The transaction list filters to show only transactions with that category. An active filter chip appears showing the selected category.
result: pass

### 11. Auto-Categorization on Sync
expected: Create a rule matching a known merchant name in your transactions. Trigger a sync. After sync completes, transactions matching that merchant should automatically have the rule's category assigned (if they were previously uncategorized).
result: pass

## Summary

total: 11
passed: 8
issues: 3 (all 3 retested: pass)
pending: 0
skipped: 0

## Gaps

- truth: "App provides default category hierarchy (income/expense with 10-15 top-level categories)"
  status: resolved
  reason: "User reported: I can navigate to the categories but there is no pre filled data"
  severity: major
  test: 1
  root_cause: "Prisma seed script never executed. Dockerfile.dev CMD only runs db push + dev server, no seed step. Seed script itself is correct with all 17 categories."
  artifacts:
    - path: "docker/Dockerfile.dev"
      issue: "CMD missing prisma db seed step (line 16)"
    - path: "prisma/seed.ts"
      issue: "Correct, no changes needed"
  missing:
    - "Add prisma db seed to Dockerfile.dev CMD after db push"
  debug_session: ".planning/debug/missing-default-categories.md"

- truth: "New rule appears in list immediately after creation without page refresh"
  status: resolved
  reason: "User reported: I can create one, but I need to refresh to see it appear"
  severity: major
  test: 5
  root_cause: "RuleList uses useState(initialRules) which ignores prop updates after mount. Server action calls revalidatePath but client component never syncs new props into local state."
  artifacts:
    - path: "app/(authenticated)/categories/components/rule-list.tsx"
      issue: "useState(initialRules) ignores prop updates (line 53)"
    - path: "app/(authenticated)/categories/components/rule-form.tsx"
      issue: "No state propagation on success"
    - path: "app/(authenticated)/categories/components/rule-item.tsx"
      issue: "Delete/update not reflected in parent state"
  missing:
    - "Add useEffect to sync local state when initialRules prop changes"
    - "Optionally call router.refresh() after mutations"
  debug_session: ".planning/debug/rule-list-not-refreshing.md"

- truth: "CategoryPicker shows scrollable dropdown of all categories with search"
  status: resolved
  reason: "User reported: The dropdown is more of a pill since uncategorised is picked. Search works but can't scroll through categories"
  severity: major
  test: 8
  root_cause: "CategoryPicker dropdown uses position:absolute but is clipped by virtualizer scroll container's contain:strict CSS property which clips all positioned descendants."
  artifacts:
    - path: "app/(authenticated)/categories/components/category-picker.tsx"
      issue: "Dropdown uses absolute positioning, clipped by contain:strict ancestor (line 91)"
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Scroll container with contain:strict + overflow-auto (lines 294-296)"
  missing:
    - "Render dropdown via React portal to document.body with position:fixed"
    - "Use getBoundingClientRect() to position portal relative to trigger"
  debug_session: ".planning/debug/category-picker-scroll.md"
