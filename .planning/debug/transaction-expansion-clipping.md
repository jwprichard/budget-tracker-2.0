---
status: diagnosed
trigger: "Investigate why the expanded transaction detail is clipped by the next row in a virtualized list."
created: 2026-02-18T00:00:00Z
updated: 2026-02-18T00:08:00Z
symptoms_prefilled: true
goal: find_root_cause_only
---

## Current Focus

hypothesis: CONFIRMED - Two distinct root causes identified
test: Complete
expecting: N/A
next_action: Document root causes and generate diagnostic report

## Symptoms

expected: Clicking transaction row expands inline detail with full content visible, compact row morphs into expanded layout
actual: Bottom half of expanded detail (including notes area) is covered by next transaction row
errors: None reported
reproduction: Click a transaction row to expand it
started: Current behavior (design issue)
additional: User wants morph/transform UX where compact row content shifts into expanded layout, not duplicate content

## Eliminated

## Evidence

- timestamp: 2026-02-18T00:01:00Z
  checked: transaction-list.tsx virtualizer configuration (lines 116-129)
  found: estimateSize returns 360px for expanded rows (line 124), virtualizer.measure() IS called after expandedId changes (lines 146-148)
  implication: The virtualizer should be recalculating heights correctly, but static estimate might be wrong

- timestamp: 2026-02-18T00:02:00Z
  checked: transaction-list.tsx rendering structure (lines 233-242)
  found: TransactionRow AND TransactionDetail are rendered as separate siblings in a wrapping div
  implication: This creates duplication - the compact row content remains visible, then detail appears below it, NOT a morph/transform

- timestamp: 2026-02-18T00:03:00Z
  checked: transaction-row.tsx component (entire file)
  found: TransactionRow is a standalone button that always renders the same compact content regardless of isExpanded prop (only affects styling)
  implication: Row doesn't conditionally render different content based on expanded state - confirms duplication issue

- timestamp: 2026-02-18T00:04:00Z
  checked: transaction-detail.tsx dimensions
  found: Detail component has complex content: merchant section (h-12), account info, amount, description, transfer status, notes textarea (rows=3), transfer toggle, all with padding/margins
  implication: Actual height likely exceeds 360px estimate, especially with textarea and spacing

- timestamp: 2026-02-18T00:05:00Z
  checked: Calculated combined height requirements
  found: |
    TransactionRow (compact): ~96px (p-4 = 16px top + bottom, h-10 icon, content)
    + TransactionDetail wrapper: p-6 = 24px top + bottom
    + Merchant section: h-12 (48px) + gap
    + Account info: ~24px
    + Amount: ~28px (text-lg)
    + Description section: label + text = ~40px
    + Optional transfer status: ~48px (when visible)
    + Notes section: label + textarea rows=3 = ~100px minimum
    + Transfer toggle: ~32px
    + space-y-4 between sections: ~6 sections × 16px = 96px
    TOTAL: 96 + 24 + 48 + 24 + 28 + 40 + 0/48 + 100 + 32 + 96 = ~488-536px minimum
  implication: Current 360px estimate is ~130-176px SHORT, causing clipping

- timestamp: 2026-02-18T00:06:00Z
  checked: Rendering architecture (transaction-list.tsx lines 233-242)
  found: |
    Structure when expanded:
    <div> (virtualizer item container)
      <TransactionRow/> (96px - ALWAYS rendered)
      {expandedId === id && <TransactionDetail/>} (conditionally added BELOW)
    </div>
  implication: This is additive rendering, not morphing - compact row stays visible and detail appears below it, duplicating content like merchant name, amount, date

- timestamp: 2026-02-18T00:07:00Z
  checked: Dynamic measurement patterns in TanStack Virtual
  found: |
    TanStack Virtual supports dynamic measurement via:
    - measureElement: ref callback that measures actual DOM height
    - virtualizer.measureElement(index) API
    - data-index attribute on elements for measurement
    Current implementation uses static estimateSize only, no measureElement
  implication: Could use dynamic measurement instead of static estimate to get exact heights

## Resolution

root_cause: |
  TWO DISTINCT ISSUES IDENTIFIED:

  1. INSUFFICIENT HEIGHT ESTIMATE (Primary cause of clipping):
     - Current: estimateSize returns static 360px for expanded rows
     - Actual: Combined height is ~488-536px minimum (TransactionRow 96px + TransactionDetail content)
     - Gap: ~130-176px of content is clipped by next row
     - Location: transaction-list.tsx line 124
     - Why: Static estimate doesn't account for actual rendered dimensions of both components combined

  2. DUPLICATE CONTENT / NO MORPH BEHAVIOR (UX issue):
     - Current: TransactionRow always renders compact view, TransactionDetail conditionally renders below it
     - Result: When expanded, merchant name/icon, amount, date appear TWICE (once in compact row, once in detail)
     - Location: transaction-list.tsx lines 233-242 (rendering structure)
     - Why: Components are siblings that both render full content, not a single morphing component
     - Missing: Conditional rendering where expanded state shows ONLY detail view with all content

  The virtualizer.measure() IS being called (lines 146-148), but it relies on estimateSize which returns incorrect static value.

fix: |
  SOLUTION APPROACH:

  For Issue #1 (Clipping):
  Option A: Increase static estimate to ~550px (quick fix, but still estimation)
  Option B: Use dynamic measurement with measureElement (better, gets exact height)
    - Add data-index attribute to virtual item divs
    - Use virtualizer.measureElement() after expansion
    - Let TanStack Virtual measure actual DOM height

  For Issue #2 (Morph UX):
  Refactor rendering architecture:
  - Create single unified component that renders EITHER compact OR expanded view
  - NOT two separate components rendered together
  - Pass isExpanded prop and conditionally render different layouts within same component boundary
  - Reuse merchant icon, name, amount elements in both layouts (actual morph)

  Recommended: Fix both issues together for proper solution

verification: N/A (diagnosis only)

files_changed:
  - app/(authenticated)/transactions/components/transaction-list.tsx
    issue: Lines 119-127 (estimateSize static value), Lines 233-242 (duplicate rendering)
    needed: Dynamic measurement + refactored rendering structure
  - app/(authenticated)/transactions/components/transaction-row.tsx
    issue: Separate compact-only component
    needed: Merge with transaction-detail.tsx or make conditional renderer
  - app/(authenticated)/transactions/components/transaction-detail.tsx
    issue: Separate expanded-only component
    needed: Merge with transaction-row.tsx or be called from unified component
