---
status: diagnosed
trigger: "filter bar only hides on scroll when calendar/date filter active, not for search/account filters"
created: 2026-02-19T00:00:00Z
updated: 2026-02-19T00:15:00Z
symptoms_prefilled: true
goal: find_root_cause_only
---

## Current Focus

hypothesis: CONFIRMED - Scroll container div unmounts/remounts when filters return 0 results then clear, orphaning the scroll listener
test: Traced complete render cycle through filter apply -> empty results -> clear -> remount
expecting: Root cause confirmed
next_action: Return diagnosis

## Symptoms

expected: Filter bar should hide on scroll down regardless of which filter type is active or was previously active
actual: Filter bar hides only with calendar filters, not search/account filters, and stays stuck visible even after clearing
errors: None
reproduction: 1. Apply search or account filter that returns few/no results 2. Clear the filter 3. Scroll down 4. Bar stays visible
started: After filter bar collapse mechanism was implemented

## Eliminated

- hypothesis: Stale closure in useScrollDirection capturing wrong scrollTop
  evidence: The ref-based lastScrollY updates correctly across renders; the issue is the listener itself not firing
  timestamp: 2026-02-19T00:08:00Z

- hypothesis: Height chain broken causing main to scroll instead of parentRef div
  evidence: contain:strict + flex-1 properly constrains the inner div; the chain works when the div exists
  timestamp: 2026-02-19T00:09:00Z

- hypothesis: nuqs URL changes cause server component re-render/remount
  evidence: nuqs uses shallow routing by default, no server component re-render
  timestamp: 2026-02-19T00:10:00Z

- hypothesis: SearchFilterBar or TransactionList unmount/remount on filter change
  evidence: Both are unconditionally rendered; no key-based remounting found
  timestamp: 2026-02-19T00:11:00Z

- hypothesis: Scroll direction feedback loop (hiding bar changes container height triggering show)
  evidence: Would affect all filter types equally, not just search/account
  timestamp: 2026-02-19T00:12:00Z

## Evidence

- timestamp: 2026-02-19T00:01:00Z
  checked: use-scroll-direction.ts effect dependency array (line 42)
  found: Effect depends on [scrollContainerRef] - the ref OBJECT, not .current. Since the ref object is stable (created by useRef), the effect runs exactly ONCE on mount.
  implication: The scroll listener is attached once and never re-attached, even if the underlying DOM element changes.

- timestamp: 2026-02-19T00:02:00Z
  checked: use-scroll-direction.ts closure capture (line 15)
  found: `const element = scrollContainerRef?.current` captures the DOM element at effect setup time. All subsequent scroll events use this captured reference.
  implication: If the DOM element is replaced (unmount/remount), the captured reference points to a dead element.

- timestamp: 2026-02-19T00:03:00Z
  checked: transaction-list.tsx conditional rendering (lines 286-292)
  found: Skeleton renders when `transactions.length === 0 && isLoading`. The scroll container div (with ref={parentRef}) is REPLACED by TransactionSkeleton during this condition.
  implication: The scroll div unmounts during loading-with-empty-data, and a NEW div mounts when data arrives.

- timestamp: 2026-02-19T00:04:00Z
  checked: Filter clearing sequence when transactions is already empty
  found: |
    1. Search returns 0 results: transactions=[], isLoading=false -> condition false, div stays
    2. User clears filter: fetchFiltered() fires, setIsLoading(true)
    3. Now: transactions.length===0 && isLoading===true -> condition TRUE -> skeleton shows, div UNMOUNTS
    4. Fetch completes: setTransactions(newData), setIsLoading(false) -> condition false -> NEW div mounts
    5. parentRef.current now points to NEW div, but useScrollDirection still has listener on OLD div
  implication: CRITICAL - This is the exact sequence that orphans the scroll listener

- timestamp: 2026-02-19T00:05:00Z
  checked: Why calendar filters are unaffected
  found: Calendar date range filters (7d, this month, last month, 3 months) filter by date range, which typically returns many transactions. The transactions array rarely becomes empty, so the skeleton condition never triggers, and the scroll div never unmounts.
  implication: Calendar filters avoid the bug because they don't produce empty result sets

- timestamp: 2026-02-19T00:06:00Z
  checked: Why search/account filters trigger the bug
  found: Searching for non-matching text or filtering by an account with few/no transactions easily produces transactions=[]. When the user then clears that filter, the skeleton condition fires (empty + loading), unmounting the scroll div.
  implication: Any filter that can produce zero results triggers the orphan listener bug on clear

- timestamp: 2026-02-19T00:07:00Z
  checked: Whether the orphan is permanent
  found: The useScrollDirection effect cleanup only runs when the effect re-runs (never, since dependency is stable) or when SearchFilterBar unmounts (only on page navigation). The orphaned listener persists for the lifetime of the page.
  implication: Once triggered, the bug is permanent until page refresh or navigation away

## Resolution

root_cause: |
  SCROLL LISTENER ORPHANED AFTER SCROLL CONTAINER REMOUNT

  The scroll container div conditionally unmounts when `transactions.length === 0 && isLoading`
  (transaction-list.tsx line 286). The `useScrollDirection` hook captures the DOM element in a
  closure on first mount (use-scroll-direction.ts line 15) and never re-captures it because
  its useEffect dependency is the stable ref object, not .current (line 42).

  The bug manifests through this sequence:
  1. User applies search/account filter -> fetch returns 0 results -> transactions=[]
  2. User clears filter -> fetchFiltered() fires -> setIsLoading(true)
  3. transactions.length===0 && isLoading===true -> skeleton replaces scroll div -> div UNMOUNTS
  4. Fetch completes -> new data arrives -> NEW scroll div mounts
  5. useScrollDirection still has its listener on the OLD (dead) div element
  6. No scroll events reach the handler -> direction stuck at "up" -> bar permanently visible

  Calendar filters avoid this because date range queries rarely return 0 results.
  Search/account filters easily produce 0 results, triggering the remount cycle.

  TWO CONTRIBUTING FACTORS:
  A) use-scroll-direction.ts: Effect dependency [scrollContainerRef] never changes (ref object
     is stable), so listener is never re-attached to new DOM elements
  B) transaction-list.tsx line 286: Conditional rendering swaps scroll div for skeleton,
     destroying and recreating the DOM element that the scroll listener targets

fix: |
  TWO COMPLEMENTARY FIXES NEEDED:

  FIX A - Make useScrollDirection resilient to element changes (use-scroll-direction.ts):
  Change the effect to observe when scrollContainerRef.current changes. Options:
  - Use a callback ref pattern instead of a ref object
  - Use a separate state to track the element and re-run the effect when it changes
  - Add a ResizeObserver or MutationObserver to detect element replacement
  - Simplest: read scrollContainerRef.current inside the scroll handler (not in the closure),
    so each scroll event reads the CURRENT element. But this doesn't work because the handler
    is attached to the wrong element.

  BEST FIX: Don't read .current in the effect setup. Instead, use a callback ref or
  re-run the effect when the element changes. Simplest approach: add the ref.current
  to a state variable and use that as the effect dependency.

  FIX B - Prevent scroll container unmounting (transaction-list.tsx):
  Instead of conditionally rendering skeleton OR scroll div, always render the scroll div
  and show skeleton INSIDE it, or show skeleton as an overlay. This keeps parentRef.current
  stable across filter changes.

  RECOMMENDED: Fix B is simpler and more robust. Always render the scroll container div,
  and conditionally render skeleton content inside it or alongside it.

verification:
files_changed: []
