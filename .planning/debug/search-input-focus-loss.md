---
status: diagnosed
trigger: "The search/filter input in the transaction list loses focus while the user is typing or backspacing, causing keystrokes to be lost."
symptoms_prefilled: true
goal: find_root_cause_only
created: 2026-02-19T00:00:00Z
updated: 2026-02-19T00:00:00Z
---

## Current Focus

hypothesis: nuqs useQueryStates triggers re-render of TransactionList on every keystroke (throttled at 300ms), which causes the useEffect at line 94 to fire a fetch, setting isLoading=true, which causes conditional rendering changes and virtualizer recalculation - but the input itself survives because SearchFilterBar is a stable component reference. The real focus loss is caused by the fetch response calling setTransactions() which rebuilds virtualRows, which triggers the virtualizer useEffect dependencies to change, causing the scroll-based useEffect (line 173) to re-run and potentially the entire component tree below SearchFilterBar to re-render heavily. However, since the input is ABOVE the virtualizer and not inside it, re-renders alone shouldn't cause focus loss. The actual culprit is the isLoading guard at line 261-263 that returns a completely different component tree (TransactionSkeleton) when transactions.length === 0 AND isLoading is true - this unmounts the entire SearchFilterBar.
test: trace the render path when search clears all results
expecting: when typing causes fetch that returns 0 results, the skeleton guard unmounts SearchFilterBar
next_action: document root cause

## Symptoms

expected: User can type continuously in the search input without interruption
actual: Search input loses focus mid-typing, keystrokes are dropped
errors: None
reproduction: Type in the search/filter bar, especially when typing quickly or backspacing
started: After SearchFilterBar was integrated into TransactionList

## Eliminated

- hypothesis: Input component defined inline causing remount
  evidence: SearchFilterBar is imported as a stable module-level component, not defined inline
  timestamp: 2026-02-19T00:00:00Z

- hypothesis: Key prop changes on parent elements
  evidence: SearchFilterBar has no key prop, and its parent div has no dynamic key
  timestamp: 2026-02-19T00:00:00Z

## Evidence

- timestamp: 2026-02-19T00:00:00Z
  checked: use-transaction-filters.ts (lines 1-42)
  found: useQueryStates from nuqs with throttleMs=300 and history="replace". The search value is stored in URL query params. Every keystroke calls setFilters which updates URL state.
  implication: nuqs throttles URL updates to 300ms, but the React state (filters object) updates immediately on each keystroke. This triggers re-renders of every component consuming useTransactionFilters().

- timestamp: 2026-02-19T00:00:00Z
  checked: transaction-list.tsx (lines 91-132)
  found: TransactionList calls useTransactionFilters() at line 91. The useEffect at line 94 depends on [filters.search, filters.accounts, filters.dateFrom, filters.dateTo]. Every search keystroke (after 300ms throttle) triggers a new fetch that sets isLoading=true, then setTransactions() with new results.
  implication: The fetch cycle (isLoading true -> false, transactions replaced) causes multiple re-renders of the entire component tree.

- timestamp: 2026-02-19T00:00:00Z
  checked: transaction-list.tsx (lines 261-263)
  found: Guard clause returns <TransactionSkeleton /> when transactions.length === 0 && isLoading. This completely replaces the normal JSX tree (which contains SearchFilterBar).
  implication: CRITICAL - If a search returns 0 results and a new fetch starts, transactions becomes [] and isLoading becomes true. The entire component tree including SearchFilterBar is unmounted and replaced with TransactionSkeleton. When fetch completes, SearchFilterBar remounts - but input focus is lost.

- timestamp: 2026-02-19T00:00:00Z
  checked: transaction-list.tsx (line 116-118)
  found: Inside fetchFiltered, setTransactions(data.transactions) replaces all transactions immediately, then on next render cycle if another fetch starts (due to continued typing), the guard at line 261 can trigger.
  implication: Rapid typing creates a race: type -> fetch starts (isLoading=true) -> results arrive (maybe empty) -> setTransactions([]) -> type again -> new fetch starts -> isLoading=true with transactions.length===0 -> SKELETON RENDERS -> SearchFilterBar unmounts -> focus lost.

- timestamp: 2026-02-19T00:00:00Z
  checked: search-filter-bar.tsx (lines 37-41)
  found: The input value is controlled by filters.search and onChange calls setFilters({ search: e.target.value }). This is a standard controlled input pattern.
  implication: The input itself is correctly implemented. Focus loss is not caused by the input component but by its parent unmounting it.

- timestamp: 2026-02-19T00:00:00Z
  checked: transaction-list.tsx useEffect dependencies (line 132, 165, 211)
  found: Multiple useEffects depend on filters or virtualizer state. The filter useEffect (line 94) fires on every filter change. The infinite scroll useEffect (line 154) depends on virtualizer.getVirtualItems() which is called on every render. The scroll listener useEffect (line 173) depends on [virtualizer, virtualRows].
  implication: Each filter change triggers cascading state updates and effects, amplifying re-renders. The virtualRows dependency on line 211 means every time transactions change, the scroll listener is torn down and re-attached.

## Resolution

root_cause: |
  Two mechanisms cause focus loss:

  **Primary (catastrophic unmount):** transaction-list.tsx line 261-263 has an early return guard:
  ```
  if (transactions.length === 0 && isLoading) {
    return <TransactionSkeleton />;
  }
  ```
  When the user types a search query that returns zero results, then continues typing (triggering another fetch), the component enters a state where transactions=[] AND isLoading=true. This completely unmounts the SearchFilterBar (and its input) and replaces it with TransactionSkeleton. When results arrive and SearchFilterBar remounts, the input has lost focus.

  **Secondary (re-render churn):** The useEffect at line 94 fires on every filter change (filters.search is a dependency). With nuqs throttleMs=300, each keystroke still updates React state immediately, causing the effect to potentially fire multiple times during rapid typing. Each fetch cycle (setIsLoading(true) -> fetch -> setTransactions -> setIsLoading(false)) triggers 2+ re-renders. Combined with virtualizer recalculations and scroll listener teardown/reattach (line 173-211), this creates significant render churn that can cause brief focus loss even without the skeleton guard.

fix: |
  1. **Fix the skeleton guard (primary fix):** Change line 261-263 to only show skeleton on INITIAL load, not on filter-triggered loads. Either:
     - Track whether this is the first load vs a filter-triggered load with a ref
     - Move SearchFilterBar OUTSIDE the guard (render it always, only skeleton the list area)
     - Best approach: Always render SearchFilterBar, only conditionally render the skeleton for the list portion below it

  2. **Debounce the search input (secondary fix):** Use a local state for the input value and debounce the setFilters call, so typing doesn't trigger fetches on every keystroke. This reduces re-render churn.

  3. **Stabilize useEffect dependencies:** The useEffect at line 173 depends on [virtualizer, virtualRows] which change on every render. Use useCallback/useMemo to stabilize these, or move the scroll listener setup to a ref-based approach.

verification: N/A (diagnosis only)
files_changed:
  - app/(authenticated)/transactions/components/transaction-list.tsx: Lines 261-263 (skeleton guard unmounts SearchFilterBar), Lines 94-132 (useEffect fires on every filter.search change)
  - src/lib/hooks/use-transaction-filters.ts: No local debounce on search - every keystroke propagates immediately
