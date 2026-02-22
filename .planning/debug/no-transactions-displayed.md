---
status: diagnosed
trigger: "Investigate why no transactions appear on the /transactions page"
created: 2026-02-19T00:00:00Z
updated: 2026-02-19T00:00:00Z
---

## Current Focus

hypothesis: useEffect with filters dependency fires on mount, overwrites SSR data with empty/failed API response
test: traced data flow from page.tsx -> TransactionList -> useEffect
expecting: confirmed - filter effect runs unconditionally on mount
next_action: report root cause

## Symptoms

expected: Transactions fetched server-side should display in the virtualized list
actual: No transactions appear on the /transactions page
errors: unknown - need browser console
reproduction: Visit /transactions page
started: Likely after plan 03-04/03-05 changes added filter-based refetching

## Eliminated

(none - root cause found on first hypothesis)

## Evidence

- timestamp: 2026-02-19T00:00:00Z
  checked: page.tsx server-side data flow
  found: Server fetches transactions correctly via getTransactions({pageSize:50}), serializes, passes to TransactionList
  implication: Server-side data fetching is correct

- timestamp: 2026-02-19T00:00:01Z
  checked: transaction-list.tsx useEffect filter refetch (lines 93-126)
  found: useEffect fires on mount with default filter values, sends fetch to /api/transactions?limit=50 (uses "limit" param instead of "pageSize")
  implication: TWO bugs - (1) effect fires on mount overwriting SSR data, (2) uses wrong param name "limit" vs "pageSize"

- timestamp: 2026-02-19T00:00:02Z
  checked: API route query parameter validation (route.ts lines 13-21)
  found: API validates "pageSize" param, not "limit". The "limit" param is silently ignored, defaulting to pageSize=50 in service
  implication: The "limit" vs "pageSize" mismatch is not the primary display bug but is a latent issue

- timestamp: 2026-02-19T00:00:03Z
  checked: API route response serialization (route.ts lines 91-98)
  found: serializeBigInt returns a JSON STRING, but it's passed to new NextResponse() not NextResponse.json(). The response body is a string with Content-Type application/json - this is actually valid
  implication: API response format is correct

- timestamp: 2026-02-19T00:00:04Z
  checked: transaction-list.tsx mount behavior with useEffect dependencies
  found: useEffect on line 93 depends on [filters.search, filters.accounts, filters.dateFrom, filters.dateTo]. On mount, these are ["", [], null, null]. The effect ALWAYS runs on mount, calling fetchFiltered() which overwrites initialTransactions with API response
  implication: SSR initial data is immediately discarded and replaced by client-side fetch

- timestamp: 2026-02-19T00:00:05Z
  checked: Whether client-side fetch could return empty data
  found: The client fetch uses "limit" param (line 105) which API ignores. But the API would still return data with default pageSize=50. However, if there's any error (e.g., serialization mismatch between server Date objects vs client ISO strings), data.transactions could be undefined
  implication: The real issue is the mount effect unconditionally firing - if it succeeds, it replaces SSR data (wasteful but works); if it fails or returns unexpected shape, transactions disappear

## Resolution

root_cause: |
  PRIMARY BUG (transaction-list.tsx lines 93-126): The useEffect for filter-based refetching
  runs unconditionally on component mount, immediately overwriting the server-rendered
  initialTransactions with a client-side API fetch. This creates a race condition and
  flash of empty content.

  SECONDARY BUG (transaction-list.tsx lines 105, 228): The client-side fetch uses
  params.set("limit", "50") but the API route (route.ts) expects "pageSize" parameter.
  The "limit" param is silently ignored by zod validation (stripped as unknown key).
  The service defaults to pageSize=50 anyway, so this doesn't cause data loss, but it's
  a param name mismatch that should be fixed.

  TERTIARY ISSUE: If the API fetch on mount fails for any reason (network, serialization,
  CORS in certain environments), the catch block logs the error but setTransactions is
  never called with valid data, and the component shows the empty state because
  transactions state was set to data.transactions (undefined) on line 110 before the
  error could be caught, OR the initial SSR data was already being shown but the
  loading state caused a re-render.

fix: |
  1. Skip the filter refetch on mount when filters are at default values (no active filters)
  2. Fix "limit" -> "pageSize" param name in both fetchFiltered and loadMore
  3. Add guard: only setTransactions if data.transactions is a valid array

verification: (not yet verified)
files_changed: []
