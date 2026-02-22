---
status: diagnosed
trigger: "Investigate why the summary bar (transaction count + total income/expenses) doesn't update when filters change."
created: 2026-02-18T00:00:00Z
updated: 2026-02-18T00:06:00Z
symptoms_prefilled: true
goal: find_root_cause_only
---

## Current Focus

hypothesis: CONFIRMED - Summary bar receives static server-side props and has no mechanism to update when filters change
test: Traced complete data flow from server to client
expecting: Root cause identified
next_action: Return diagnosis

## Symptoms

expected: Summary bar should update to reflect filtered transaction totals when user applies search or date filters
actual: Summary bar shows initial totals but doesn't update when filters change
errors: None reported
reproduction: Apply search or date filters to transactions
started: Unknown - behavior issue

## Eliminated

## Evidence

- timestamp: 2026-02-18T00:01:00Z
  checked: summary-bar.tsx component architecture
  found: Client component that receives count, totalInCents, totalOutCents as props only
  implication: Component is "dumb" - just displays props, cannot update itself

- timestamp: 2026-02-18T00:02:00Z
  checked: page.tsx data flow
  found: Server component fetches summary via getTransactionSummary({}) and passes serialized values to both SummaryBar and TransactionList as initial props
  implication: Summary is fetched once at server-side render with no filters

- timestamp: 2026-02-18T00:03:00Z
  checked: transaction-list.tsx filtering behavior
  found: useEffect re-fetches transactions when filters change (line 82-110), but only updates transactions state, not summary
  implication: When filters change, new transaction list is fetched but summary data is not updated

- timestamp: 2026-02-18T00:04:00Z
  checked: /api/transactions route response
  found: API returns only { transactions, hasMore } - no summary data in response
  implication: When TransactionList re-fetches on filter change, it receives no summary data to pass up

- timestamp: 2026-02-18T00:05:00Z
  checked: transaction-query-service.ts
  found: getTransactionSummary function exists and accepts same filter params as getTransactions
  implication: Backend capability exists to calculate filtered summary - just not exposed via API or used client-side

- timestamp: 2026-02-18T00:06:00Z
  checked: Component hierarchy and data flow
  found: page.tsx (server) -> SummaryBar (props) + TransactionList (props + manages filters)
  implication: SummaryBar is sibling to TransactionList, receives initial props only, no mechanism for updates

## Resolution

root_cause: |
  The summary bar is disconnected from the filter state. Here's the data flow:

  1. Server-side (page.tsx): Fetches summary with NO filters via getTransactionSummary({})
  2. SummaryBar receives static props from server render
  3. TransactionList re-fetches transactions when filters change (line 82-110 in transaction-list.tsx)
  4. API route /api/transactions returns only { transactions, hasMore } - no summary data
  5. SummaryBar never receives updated summary values

  The architecture has a fundamental gap:
  - TransactionList (client component) manages filter state and re-fetches transactions
  - SummaryBar (client component) is a "dumb" display component with no state
  - No component fetches or manages filtered summary data
  - API route doesn't return summary with transaction responses

  Result: Summary shows ALL transactions (unfiltered), while list shows filtered transactions.

fix:
verification:
files_changed: []
