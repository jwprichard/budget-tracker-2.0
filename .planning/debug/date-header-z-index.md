---
status: resolved
trigger: "Pinned date header renders in front of account filter dropdown"
created: 2026-02-19T00:00:00Z
updated: 2026-02-19T00:00:00Z
---

## Current Focus

hypothesis: Pinned date header (z-20) is a sibling stacking context that comes after SearchFilterBar (z-20) in DOM order, so it paints on top of the dropdown even though the dropdown has z-40 inside its parent
test: Check DOM order and z-index values
expecting: Confirm sibling stacking context issue
next_action: Fix applied - raise SearchFilterBar z-index above pinned header

## Symptoms

expected: Account filter dropdown should render above the pinned date header
actual: Pinned date header overlaps/blocks the dropdown
errors: none (visual stacking bug)
reproduction: Open account filter dropdown while pinned date header is visible
started: After pinned date header feature was added

## Eliminated

(none needed - root cause found on first hypothesis)

## Evidence

- timestamp: 2026-02-19
  checked: transaction-list.tsx lines 266-277 (DOM order)
  found: SearchFilterBar rendered at line 267, pinned header at line 273-277. Both are siblings in flex column. Pinned header comes AFTER SearchFilterBar in DOM.
  implication: Later DOM siblings paint on top when z-index is equal

- timestamp: 2026-02-19
  checked: search-filter-bar.tsx line 30, transaction-list.tsx line 274
  found: Both use z-20. SearchFilterBar has "sticky top-0 z-20", pinned header has "sticky top-0 z-20"
  implication: Same z-index + later DOM order = pinned header wins

- timestamp: 2026-02-19
  checked: filter-controls.tsx lines 113, 116
  found: Dropdown backdrop is z-30, dropdown menu is z-40 - but both are INSIDE the SearchFilterBar's z-20 stacking context
  implication: z-40 inside z-20 parent cannot escape the z-20 stacking context to beat a sibling z-20

## Resolution

root_cause: CSS stacking context issue. The SearchFilterBar and pinned date header are sibling elements both with z-20. The dropdown (z-40) is nested inside SearchFilterBar's stacking context and cannot escape it. Since the pinned date header comes later in DOM order, it paints on top of the SearchFilterBar (and its dropdown).
fix: Raise SearchFilterBar z-index to z-30 so its stacking context is above the pinned header's z-20. The dropdown (z-40 within) will then always render above.
verification: Dropdown should render above pinned date header after fix.
files_changed:
  - app/(authenticated)/transactions/components/search-filter-bar.tsx
