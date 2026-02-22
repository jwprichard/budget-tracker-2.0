---
status: diagnosed
trigger: "Spacing still changes, plus the panel moves down, doesn't open up in the place you would expect it to."
created: 2026-02-19T00:00:00Z
updated: 2026-02-19T00:10:00Z
symptoms_prefilled: true
goal: find_root_cause_only
---

## Current Focus

hypothesis: CONFIRMED - Three interacting root causes identified
test: Source code analysis of TanStack Virtual core + transaction-list.tsx
expecting: N/A
next_action: Document root causes and return diagnosis

## Symptoms

expected: Consistent gaps between rows at all times; expanded panel opens in place (row morphs from compact to expanded without shifting down)
actual: Gaps between rows still change during scroll/expand; expanded panel appears to shift/move down instead of opening in place
errors: None (visual bugs)
reproduction: Click any transaction row to expand; scroll through list
started: Persists after prior fixes (gap:2, getItemKey, expandedIdRef, border-b removal)

## Eliminated

## Evidence

- timestamp: 2026-02-19T00:01:00Z
  checked: transaction-list.tsx current virtualizer config (lines 140-155)
  found: |
    Prior fixes ARE applied: gap:2 (line 153), getItemKey (line 154), expandedIdRef (lines 91-92, 147).
    estimateSize returns 500 for expanded, 96 for normal, 48 for header.
    measureElement ref is set on wrapper divs (line 308).
    virtualizer.measure() called on expandedId change (lines 172-174).
  implication: Prior fixes are in place but issues persist - root cause is deeper.

- timestamp: 2026-02-19T00:02:00Z
  checked: TanStack virtual-core measure() implementation (node_modules/@tanstack/virtual-core/src/index.ts line 1202-1206)
  found: |
    measure() does: this.itemSizeCache = new Map() (clears ALL measured sizes).
    Then calls this.notify(false) which triggers re-render.
    After this, getMeasurements() rebuilds ALL items using estimateSize (line 763)
    because itemSizeCache is empty. measureElement ref callback fires AFTER
    the render, causing a second layout pass with actual sizes.
  implication: measure() causes a two-phase layout: first with estimates, then with measurements. This creates visible jumping.

- timestamp: 2026-02-19T00:03:00Z
  checked: getMeasurements() logic (virtual-core lines 759-764)
  found: |
    const measuredSize = itemSizeCache.get(key)
    const size = typeof measuredSize === 'number' ? measuredSize : this.options.estimateSize(i)
    When measure() clears itemSizeCache, ALL items fall back to estimateSize.
    For items NOT in viewport, they STAY at estimate until scrolled into view.
  implication: Off-screen items accumulate estimation errors, causing position drift visible during scrolling.

- timestamp: 2026-02-19T00:04:00Z
  checked: measureElement ref callback behavior (virtual-core lines 918-930)
  found: |
    measureElement fires on: (1) initial mount, (2) ResizeObserver callback.
    When row expands, the wrapper div's content changes entirely (compact->expanded
    are different return branches in TransactionRow lines 155 vs 215).
    ResizeObserver WILL fire when the div resizes, but there's a timing gap:
    - Frame 1: measure() clears cache, render uses estimates (500px for expanded)
    - Frame 2: ResizeObserver fires, measures actual DOM height (may differ from 500px)
    - This causes a visible two-frame layout shift.
  implication: The estimate-then-measure cycle creates the "panel moves down" visual artifact.

- timestamp: 2026-02-19T00:05:00Z
  checked: Whether measure() is even needed given measureElement is in use
  found: |
    With measureElement on every item, TanStack Virtual already measures items
    via ResizeObserver. When a row's content changes (expand/collapse), the
    ResizeObserver detects the size change and calls _measureElement -> resizeItem,
    which updates itemSizeCache and triggers a re-render.
    The explicit measure() call WIPES the cache, forcing all items back to estimates,
    THEN the ResizeObserver re-measures visible items again.
    This is counterproductive - it destroys good measurements unnecessarily.
  implication: The useEffect calling virtualizer.measure() on expandedId change is the PRIMARY cause of both bugs.

- timestamp: 2026-02-19T00:06:00Z
  checked: estimateSize accuracy for non-expanded rows
  found: |
    estimateSize returns 96 for normal transaction rows. Actual compact row:
    button with p-4 (16px*2=32px padding) + h-10 icon (40px) + mt-1 text = ~90px.
    If actual measured size is ~90px but estimate is 96px, that's 6px error per row.
    After measure() clears cache, 10 rows = 60px cumulative drift before
    ResizeObserver re-measures them.
  implication: Even small estimate inaccuracy causes visible gaps when cache is wiped.

- timestamp: 2026-02-19T00:07:00Z
  checked: Whether removing measure() call would break expand/collapse
  found: |
    Without measure(), when expandedId changes:
    1. React re-renders TransactionRow with isExpanded=true
    2. Row content changes from compact (button) to expanded (div with details)
    3. Wrapper div resizes
    4. ResizeObserver fires -> _measureElement -> resizeItem -> updates itemSizeCache
    5. notify() triggers re-render with correct sizes
    This is the CORRECT flow. No manual measure() needed.
    The only thing measure() was doing was providing the intermediate estimate
    (500px) BEFORE the actual measurement, but this causes jumping.
  implication: Removing the measure() call should fix both issues.

## Resolution

root_cause: |
  THREE ROOT CAUSES creating the two reported bugs:

  **RC1 (PRIMARY - causes BOTH bugs): `virtualizer.measure()` call destroys measurement cache**
  File: /home/ubuntu/repos/other/budget-tracker-2.0/app/(authenticated)/transactions/components/transaction-list.tsx, lines 172-174
  ```typescript
  useEffect(() => {
    virtualizer.measure();
  }, [expandedId]);
  ```

  This `measure()` call clears `itemSizeCache` (virtual-core line 1203), forcing ALL items
  back to `estimateSize` values. This creates a two-phase layout:
  - Phase 1: All items use estimates (96px for rows, 500px for expanded)
  - Phase 2: ResizeObserver re-measures visible items, correcting sizes

  The phase 1->2 transition is visible as:
  - **"Panel moves down"**: Expanded row jumps from estimate (500px) to actual measured height
  - **"Gaps change"**: All visible rows jump from estimates to measurements, each with small errors

  Off-screen items never get re-measured until scrolled into view, so their estimate-based
  positions cause cumulative drift visible during scrolling.

  **The fix: REMOVE the `virtualizer.measure()` call entirely.** With `measureElement`
  (ref={virtualizer.measureElement}) already on every item wrapper div, the ResizeObserver
  automatically detects size changes when rows expand/collapse. No manual cache invalidation needed.

  **RC2 (CONTRIBUTING): estimateSize of 96px doesn't match actual compact row height**
  File: /home/ubuntu/repos/other/budget-tracker-2.0/app/(authenticated)/transactions/components/transaction-list.tsx, line 150

  The compact TransactionRow actual height is likely ~88-92px (p-4 padding = 32px, h-10 icon = 40px,
  plus text and margins). The 96px estimate has ~4-8px error. While measureElement corrects this
  for visible items, the estimate is used for off-screen items and during the measure() cache wipe.

  **The fix: Either tune the estimate closer to actual, or (better) just remove the measure() call
  so estimates are only used once on initial mount, never re-applied to already-measured items.**

  **RC3 (CONTRIBUTING): estimateSize of 500px for expanded rows may not match actual height**
  File: /home/ubuntu/repos/other/budget-tracker-2.0/app/(authenticated)/transactions/components/transaction-list.tsx, line 148

  The expanded view height varies by content (notes length, transfer status visibility, etc.).
  A static 500px estimate will be wrong for most rows. During the measure() cache wipe, this
  wrong estimate is applied, then corrected by ResizeObserver - causing the visible jump.

  **The fix: Same as RC1 - remove measure() call. With measureElement, the estimate only matters
  for the initial mount before first measurement. After that, actual measurements are cached.**

fix: |
  PRIMARY FIX (addresses all three root causes):

  In /home/ubuntu/repos/other/budget-tracker-2.0/app/(authenticated)/transactions/components/transaction-list.tsx:

  1. REMOVE the useEffect that calls virtualizer.measure() on expandedId change (lines 172-174):
     ```typescript
     // DELETE THESE LINES:
     useEffect(() => {
       virtualizer.measure();
     }, [expandedId]);
     ```

  2. The estimateSize function can stay as-is (it's only used for initial sizing before
     measureElement takes over). But if you want to improve initial render accuracy,
     tune the compact row estimate from 96 to match actual measured height (~88-92px).

  WHY THIS WORKS:
  - measureElement (ref={virtualizer.measureElement}) + data-index already on every wrapper div
  - ResizeObserver automatically fires when a row's content changes (compact <-> expanded)
  - _measureElement -> resizeItem -> updates itemSizeCache -> notify() -> re-render
  - This is ONE layout pass with actual measurements, no estimate->measure two-phase jump
  - Off-screen items keep their measured sizes (no cache wipe), eliminating scroll drift

  OPTIONAL IMPROVEMENT:
  If there's still a brief flash during expand (before ResizeObserver fires), consider
  using CSS `contain: content` on row wrappers to hint layout containment, or add a
  CSS transition on the expanded content height for a smooth visual transition.

verification: N/A (diagnosis only)

files_changed:
  - /home/ubuntu/repos/other/budget-tracker-2.0/app/(authenticated)/transactions/components/transaction-list.tsx
    issue: Lines 172-174 (useEffect calling virtualizer.measure() on expandedId change)
    needed: Remove the useEffect entirely
