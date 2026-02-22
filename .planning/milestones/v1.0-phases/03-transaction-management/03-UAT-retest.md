---
status: diagnosed
phase: 03-transaction-management
source: 03-04-SUMMARY.md, 03-05-SUMMARY.md, 03-06-SUMMARY.md, 03-07-SUMMARY.md
started: 2026-02-19T08:00:00Z
updated: 2026-02-19T09:00:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Row Gap Consistency
expected: Scroll through the transaction list and click to expand/collapse rows. The spacing between transaction rows should stay consistent — no flickering gaps or missing borders during expand/collapse or while scrolling.
result: issue
reported: "Nope, spacing still changes, plus the panel moves down, doesn't open up in the place you would expect it to."
severity: major

### 2. Search Input Focus
expected: Click the search box and start typing a merchant name. The input should keep focus the entire time — no deselecting, no lost keystrokes, no jumping out of the field as you type or backspace.
result: pass

### 3. Filter Bar Layout Collapse
expected: Scroll down through transactions. The search/filter bar hides AND the summary bar (transaction count, income/expenses) moves up to fill the space — no blank gap left behind. Scroll back up and the filter bar reappears.
result: issue
reported: "The filter bar disappears but if I filter on anything but calendar it doesn't disappear, even if I get rid of the filter."
severity: major

### 4. Pinned Date Header Accuracy
expected: Scroll through transactions. The pinned date header at the top updates to match the date group currently visible. It should change right as you scroll past each date boundary — not lagging several groups behind.
result: issue
reported: "It's slightly off but not too bad, could add it to the look later category. When we polish up the UI/UX"
severity: minor

### 5. Filter Dropdown Z-Index
expected: Open the account filter dropdown. The pinned date header should NOT overlap or render in front of the dropdown. The dropdown should appear fully on top.
result: pass

## Summary

total: 5
passed: 2
issues: 3
pending: 0
skipped: 0

## Gaps

- truth: "Transaction row gaps remain consistent and expanded panel opens in place"
  status: failed
  reason: "User reported: Nope, spacing still changes, plus the panel moves down, doesn't open up in the place you would expect it to."
  severity: major
  test: 1
  root_cause: "useEffect calling virtualizer.measure() on expandedId change wipes the entire itemSizeCache, forcing a two-phase estimate-then-remeasure cycle. Phase 1 uses inaccurate estimateSize values (96px vs actual ~90px for compact, static 500px for expanded), causing visible row shifting and expand position jump. measureElement+ResizeObserver already handles size changes automatically — the measure() call is actively counterproductive."
  artifacts:
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Lines 172-174: useEffect calls virtualizer.measure() on expandedId change, destroying measurement cache"
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Line 150: estimateSize returns 96px for compact rows but actual is ~88-92px"
  missing:
    - "Remove the useEffect that calls virtualizer.measure() on expandedId change (lines 172-174)"
    - "Optionally tune estimateSize compact value from 96 to ~90 for better initial render"
  debug_session: ".planning/debug/row-gaps-and-expand-shift.md"
- truth: "Filter bar hides on scroll regardless of which filters are active"
  status: failed
  reason: "User reported: The filter bar disappears but if I filter on anything but calendar it doesn't disappear, even if I get rid of the filter."
  severity: major
  test: 3
  root_cause: "useScrollDirection captures scrollContainerRef.current once on mount (line 15) and never re-attaches because the dependency is the stable ref object. When search/account filters return 0 results, the skeleton guard (transactions.length === 0 && isLoading) unmounts the scroll container div. When data returns, a new div mounts but the scroll listener is still on the dead element. Calendar filters rarely produce 0 results so never trigger this. The fix is to always render the scroll container div and put skeleton content inside it."
  artifacts:
    - path: "src/lib/hooks/use-scroll-direction.ts"
      issue: "Lines 14-42: Effect captures DOM element once, ref object dependency never changes so listener never re-attaches"
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Line 286: Conditional rendering unmounts scroll container div when transactions.length === 0 && isLoading"
  missing:
    - "Always render the scroll container div (parentRef) — move skeleton inside it instead of replacing it"
  debug_session: ".planning/debug/filter-bar-scroll-hide.md"
- truth: "Pinned date header updates accurately at each date group boundary"
  status: deferred
  reason: "User reported: slightly off, not too bad — polish later during UI/UX phase"
  severity: minor
  test: 4
  root_cause: ""
  artifacts: []
  missing: []
  debug_session: ""
