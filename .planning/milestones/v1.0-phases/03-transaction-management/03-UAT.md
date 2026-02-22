---
status: diagnosed
phase: 03-transaction-management
source: 03-04-SUMMARY.md, 03-05-SUMMARY.md
started: 2026-02-19T00:00:00Z
updated: 2026-02-19T01:00:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Transaction Row Morph Expansion
expected: Click any transaction row. It morphs in place — icon grows, merchant becomes heading, details expand below without duplicating content. No clipping by the next row.
result: issue
reported: "Looks good. The gap between 2 transactions doesn't stay consistent, sometimes it's there and sometimes it isn't. Tends to happen when you click on one of the transactions or scroll."
severity: cosmetic

### 2. Notes Autosave (Previously Skipped)
expected: Expand a transaction, type a note in the textarea. After ~500ms pause, it should save. Close and reopen — note persists.
result: pass

### 3. Summary Bar Updates with Filters
expected: Apply a search term or account filter. The summary bar (transaction count, income, expenses) should update to reflect the filtered results.
result: issue
reported: "It does work, however the filter bar deselects as I'm typing or backspacing causing keystrokes not to work."
severity: major

### 4. Search/Filter Bar Hides on Scroll
expected: Scroll down through the transaction list. The search/filter bar should slide up and hide. Scroll back up — it reappears.
result: issue
reported: "Yep the search and filter bar disappear, but the transaction count and in/out don't move up to fill the space leaving a big blank spot."
severity: cosmetic

### 5. Pinned Date Headers
expected: Scroll through transactions. A pinned date header at the top of the list shows the current date group. It updates as you scroll past different date groups.
result: issue
reported: "It does update as I scroll down but it's not exact, e.g. you scroll pass the 14th but get all the way to the 11th before it shows up."
severity: minor

### 6. Account Filter Works
expected: Click the account filter, select one account. Only that account's transactions appear. Clear it — all transactions return.
result: issue
reported: "It works, however the updating date from the previous test overlaps it, like it renders in front."
severity: cosmetic

## Summary

total: 6
passed: 1
issues: 5
pending: 0
skipped: 0

## Gaps

- truth: "Transaction list page displays all imported transactions"
  status: fixed
  reason: "User reported: Fail: There are no transactions appearing at all"
  severity: blocker
  test: 1
  root_cause: "useEffect fires on mount with empty filters, overwriting valid SSR data with client-side fetch. Also 'limit' param should be 'pageSize'."
  artifacts:
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "useEffect on mount overwrites SSR data; wrong param name 'limit' instead of 'pageSize'"
  missing:
    - "Skip initial mount in filter useEffect (SSR data already loaded)"
    - "Fix param name from 'limit' to 'pageSize'"
  debug_session: ".planning/debug/no-transactions-displayed.md"
- truth: "Transaction row gaps remain consistent during expand/collapse and scroll"
  status: failed
  reason: "User reported: The gap between 2 transactions doesn't stay consistent, sometimes it's there and sometimes it isn't. Tends to happen when you click on one of the transactions or scroll."
  severity: cosmetic
  test: 1
  root_cause: "Three interacting issues: (1) No gap prop on virtualizer — gaps depend on pixel-perfect measurement. (2) Stale estimateSize closure over expandedId causes wrong size estimates for off-screen items. (3) No getItemKey — index-based identity causes measurement cache mismatches on array mutations."
  artifacts:
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Virtualizer config missing gap and getItemKey props; estimateSize captures expandedId in stale closure"
    - path: "app/(authenticated)/transactions/components/transaction-row.tsx"
      issue: "Uses border-b for visual gaps instead of virtualizer spacing"
  missing:
    - "Add gap: 1 or 2 to useVirtualizer config"
    - "Add getItemKey: (index) => virtualRows[index].id for stable identity"
    - "Use expandedIdRef inside estimateSize instead of closing over state"
    - "Remove border-b from rows, let virtualizer control spacing"
  debug_session: ".planning/debug/transaction-row-gap.md"
- truth: "Search/filter input maintains focus while typing"
  status: failed
  reason: "User reported: the filter bar deselects as I'm typing or backspacing causing keystrokes not to work"
  severity: major
  test: 3
  root_cause: "Skeleton guard at lines 261-263 unmounts entire component tree (including search input) when transactions.length === 0 && isLoading. Also no local input debounce — every keystroke triggers fetch, causing re-render churn and unstable useEffect deps."
  artifacts:
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Skeleton guard unmounts SearchFilterBar; filter useEffect fires on every keystroke; scroll useEffect has unstable deps [virtualizer, virtualRows]"
    - path: "src/lib/hooks/use-transaction-filters.ts"
      issue: "No local input debounce — React state updates synchronously on every keystroke"
  missing:
    - "Move SearchFilterBar outside skeleton guard so it never unmounts"
    - "Add local input state with debounce before calling setFilters"
    - "Stabilize useEffect dependencies with useMemo for virtualRows"
  debug_session: ".planning/debug/search-input-focus-loss.md"
- truth: "Summary bar moves up to fill space when search/filter bar hides on scroll"
  status: failed
  reason: "User reported: the search and filter bar disappear, but the transaction count and in/out don't move up to fill the space leaving a big blank spot"
  severity: cosmetic
  test: 4
  root_cause: "SearchFilterBar hides using translateY(-100%) which is visual-only — does not collapse layout space. SummaryBar stays pinned below the invisible gap. Also SummaryBar has sticky top-0 but is outside scroll container so sticky is inert."
  artifacts:
    - path: "app/(authenticated)/transactions/components/search-filter-bar.tsx"
      issue: "Uses transform-only hide (-translate-y-full) which doesn't collapse layout box"
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Flex layout doesn't account for transform not collapsing space"
    - path: "app/(authenticated)/transactions/components/summary-bar.tsx"
      issue: "sticky top-0 has no effect outside scroll container"
  missing:
    - "Replace transform hide with max-h-0 overflow-hidden opacity-0 transition"
    - "Remove inert sticky top-0 from SummaryBar"
  debug_session: ".planning/debug/search-filter-bar-scroll-hide.md"
- truth: "Pinned date header updates accurately as you scroll past each date group"
  status: failed
  reason: "User reported: it does update as I scroll down but it's not exact, e.g. you scroll pass the 14th but get all the way to the 11th before it shows up"
  severity: minor
  test: 5
  root_cause: "Scroll handler uses visibleItems[0].index from getVirtualItems() which includes overscan buffer items (overscan: 10). First item is ~10 rows above actual viewport, so backward scan finds a date header several groups behind."
  artifacts:
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Line 185: uses overscan-inclusive first item instead of scroll-offset-aware lookup"
  missing:
    - "Use scrollTop to find first virtual item whose .start >= scrollTop"
    - "Scan backward from that item's index to find correct date header"
  debug_session: ".planning/debug/pinned-date-header-lag.md"
- truth: "Pinned date header does not overlap filter dropdowns"
  status: fixed
  reason: "User reported: the updating date from the previous test overlaps the account filter, like it renders in front"
  severity: cosmetic
  test: 6
  root_cause: "SearchFilterBar and pinned date header both had z-20. Pinned header later in DOM order paints on top. Dropdown z-40 trapped inside parent z-20 stacking context."
  artifacts:
    - path: "app/(authenticated)/transactions/components/search-filter-bar.tsx"
      issue: "z-20 stacking context too low — bumped to z-30"
  missing: []
  debug_session: ".planning/debug/date-header-z-index.md"
