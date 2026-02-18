---
status: diagnosed
phase: 03-transaction-management
source: 03-01-SUMMARY.md, 03-02-SUMMARY.md, 03-03-SUMMARY.md
started: 2026-02-18T12:00:00Z
updated: 2026-02-18T12:00:00Z
---

## Current Test

number: --
name: --
expected: |
  [testing complete]

## Tests

### 1. Transaction List Page Loads
expected: Navigate to /transactions. After syncing, page shows transactions grouped by date with sticky headers ("Today", "Yesterday", "Feb 15" etc.)
result: issue
reported: "Date headers not sticky — they scroll with the list instead of sticking to top"
severity: cosmetic

### 2. Transaction Row Display
expected: Each transaction shows: merchant name (or first-letter avatar), amount (green for income, red for expense), date/time, and account name badge. Amounts should use tabular number alignment.
result: pass

### 3. Inline Detail Expansion
expected: Click any transaction row — it expands inline showing full details: larger merchant name, full date/time, account, original bank description, and a notes textarea.
result: issue
reported: "The area expands but the bottom half is covered by the next transaction e.g. you can't see the notes area. Also the ui doesn't behave as I would expect. I would want the original transaction to kind of transform/morph such that it doesn't duplicate but expand in size with the details in the original transaction shifting into where they should be expanded."
severity: major

### 4. Notes Autosave
expected: In expanded detail, type a note in the textarea. After ~500ms pause, "Saving..." appears briefly then "Saved". Close and reopen the row — your note persists.
result: skipped
reason: Blocked by Test 3 — expanded detail clipped, notes area not accessible

### 5. Search Transactions
expected: Type a merchant name in the search bar at top. Transactions filter instantly as you type. URL updates with ?search=... parameter.
result: pass

### 6. Account Filter
expected: Click the account filter dropdown. You see checkboxes for each bank account. Select one — only that account's transactions show. URL updates with account param.
result: issue
reported: "fail, the account doesn't filter at all."
severity: major

### 7. Date Range Presets
expected: Click date filter, select "This month". Only current month's transactions show. URL updates with dateFrom/dateTo params. Try "Last 7 days" — results narrow further.
result: pass

### 8. Filter Persistence on Refresh
expected: Set a search term and/or account filter. Refresh the page (F5). Filters are restored from URL — same results show without re-entering filters.
result: pass

### 9. Summary Bar
expected: Below the search bar, a summary line shows: transaction count, total income (green), and total expenses (red). These update when filters change.
result: issue
reported: "fail: don't update at all."
severity: major

### 10. Scroll Behavior
expected: Scroll down through transactions — the search/filter bar slides up and hides. Scroll back up — it reappears smoothly.
result: issue
reported: "Fail: Search and filters remain regardless of scrolling."
severity: minor

### 11. Infinite Scroll
expected: If you have 50+ transactions, scroll to the bottom. More transactions load automatically without a "Load More" button. A small spinner may appear briefly.
result: pass

### 12. Empty State
expected: If no transactions exist (before syncing), page shows "No transactions yet — sync your accounts to get started" with a Sync button.
result: pass

## Summary

total: 12
passed: 6
issues: 5
pending: 0
skipped: 1

## Gaps

- truth: "Date group headers stick to top of list while scrolling through that date's transactions"
  status: failed
  reason: "User reported: Date headers not sticky — they scroll with the list instead of sticking to top"
  severity: cosmetic
  test: 1
  root_cause: "CSS sticky positioning breaks inside TanStack Virtual — virtual items are absolutely positioned, which prevents sticky behavior"
  artifacts:
    - path: "app/(authenticated)/transactions/components/date-group-header.tsx"
      issue: "sticky top-0 z-10 has no effect inside virtualizer's absolute positioning"
  missing:
    - "Custom sticky header implementation that tracks scroll position and renders pinned header outside virtualizer"
  debug_session: ""

- truth: "Clicking a transaction row expands inline showing full details without being clipped, and the row morphs/transforms rather than duplicating content"
  status: failed
  reason: "User reported: Bottom half of expanded area covered by next transaction (can't see notes). Also wants row to morph/transform in place rather than showing duplicate content below."
  severity: major
  test: 3
  root_cause: "Two issues: (1) estimateSize returns 360px for expanded rows but actual content is ~500px+, causing clipping. (2) TransactionRow and TransactionDetail render as siblings — compact row stays visible while detail appends below, duplicating merchant/amount/date info."
  artifacts:
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "estimateSize returns 360px for expanded rows (actual ~500px+); row and detail rendered as siblings"
    - path: "app/(authenticated)/transactions/components/transaction-row.tsx"
      issue: "Always renders compact view, no awareness of expanded state layout"
    - path: "app/(authenticated)/transactions/components/transaction-detail.tsx"
      issue: "Separate component duplicates info from compact row"
  missing:
    - "Unified component that morphs between compact/expanded layouts instead of rendering both"
    - "Dynamic height measurement or correct estimateSize for expanded state"
  debug_session: ""

- truth: "Selecting an account in the filter dropdown filters transactions to only that account"
  status: resolved
  reason: "User reported: fail, the account doesn't filter at all."
  severity: major
  test: 6
  root_cause: "Parameter name mismatch: frontend sends 'accountIds' but API route expected 'accounts'. Fixed in commit 67a719e."
  artifacts:
    - path: "app/api/transactions/route.ts"
      issue: "Parameter name 'accounts' didn't match frontend 'accountIds'"
  missing: []
  debug_session: ".planning/debug/resolved/account-filter-not-working.md"

- truth: "Summary bar updates transaction count and totals when filters change"
  status: failed
  reason: "User reported: fail: don't update at all."
  severity: major
  test: 9
  root_cause: "Summary is fetched server-side once with no filter params (page.tsx:38). SummaryBar receives static props. When client-side filters change and transactions re-fetch, summary is never re-fetched. Backend getTransactionSummary already supports filters but no client-side path calls it."
  artifacts:
    - path: "app/(authenticated)/transactions/page.tsx"
      issue: "getTransactionSummary({}) called with empty params, result passed as static props"
    - path: "app/(authenticated)/transactions/components/summary-bar.tsx"
      issue: "Display-only component with no update mechanism"
    - path: "app/(authenticated)/transactions/components/transaction-list.tsx"
      issue: "Re-fetches transactions on filter change but not summary"
  missing:
    - "Include summary data in /api/transactions response or add separate summary endpoint"
    - "SummaryBar needs to receive updated data when filters change"
  debug_session: ""

- truth: "Search/filter bar hides on scroll down and reappears on scroll up"
  status: failed
  reason: "User reported: Fail: Search and filters remain regardless of scrolling."
  severity: minor
  test: 10
  root_cause: "useScrollDirection listens to window.scrollY but scrolling happens inside the virtualized container (overflow-auto div with parentRef). Window never fires scroll events because the page itself doesn't scroll."
  artifacts:
    - path: "src/lib/hooks/use-scroll-direction.ts"
      issue: "Hardcoded to window scroll events, not the actual scrolling container"
    - path: "app/(authenticated)/transactions/components/search-filter-bar.tsx"
      issue: "Calls useScrollDirection() without passing scroll container ref"
  missing:
    - "useScrollDirection needs to accept optional scrollContainerRef param"
    - "Transaction list's parentRef needs to be passed to search-filter-bar"
  debug_session: ""
