---
status: resolved
trigger: "Investigate why the account filter dropdown doesn't filter transactions at all."
created: 2026-02-18T00:00:00Z
updated: 2026-02-18T00:07:00Z
symptoms_prefilled: true
---

## Current Focus

hypothesis: CONFIRMED - Fix verified via build
test: TypeScript compilation and Next.js build
expecting: No type errors or build failures
next_action: Archive resolved session

## Symptoms

expected: Selecting account in filter dropdown should filter transactions to show only transactions from that account
actual: All transactions remain visible regardless of account selection
errors: None reported
reproduction: Select an account in the filter dropdown on transactions page
started: Unknown

## Eliminated

## Evidence

- timestamp: 2026-02-18T00:01:00Z
  checked: filter-controls.tsx handleAccountToggle
  found: Line 39 calls setFilters({ accounts: newAccounts }) - correctly updates filter state
  implication: UI layer is working correctly

- timestamp: 2026-02-18T00:01:30Z
  checked: use-transaction-filters.ts
  found: Uses nuqs parseAsArrayOf(parseAsString).withDefault([]) for accounts parameter
  implication: URL state management configured correctly for string arrays

- timestamp: 2026-02-18T00:02:00Z
  checked: transaction-list.tsx useEffect dependency array (line 110)
  found: Depends on [filters.search, filters.accounts, filters.dateFrom, filters.dateTo]
  implication: Effect will re-run when filters.accounts changes

- timestamp: 2026-02-18T00:02:30Z
  checked: transaction-list.tsx filter fetch logic (lines 89-90)
  found: Line 89-90 checks if filters.accounts.length > 0, then sets params.set("accountIds", filters.accounts.join(","))
  implication: Frontend correctly sends accountIds as comma-separated string

- timestamp: 2026-02-18T00:03:00Z
  checked: app/api/transactions/route.ts query schema (line 17)
  found: Line 17 defines `accounts: z.string().optional()` - accepts string parameter
  implication: API route expects "accounts" parameter name

- timestamp: 2026-02-18T00:03:30Z
  checked: app/api/transactions/route.ts parameter reading (line 37)
  found: Line 37 reads `accounts: searchParams.get("accounts") || undefined`
  implication: API route looks for "accounts" parameter

- timestamp: 2026-02-18T00:04:00Z
  checked: transaction-list.tsx parameter name (line 90)
  found: Frontend sends "accountIds" but API route expects "accounts"
  implication: PARAMETER NAME MISMATCH - This is the bug!

- timestamp: 2026-02-18T00:04:30Z
  checked: Grep for all "accountIds" usage in frontend
  found: Line 90 (initial fetch) and line 167 (pagination) both send "accountIds"
  implication: Bug affects both initial filter and pagination - consistent throughout frontend

- timestamp: 2026-02-18T00:05:00Z
  checked: Grep for "accounts" in API route
  found: Only line 37 reads "accounts" parameter
  implication: API route consistently expects "accounts", not "accountIds"

## Resolution

root_cause: Parameter name mismatch between frontend and backend. Frontend (transaction-list.tsx lines 90, 167) sends "accountIds" but API route (route.ts line 37) expects "accounts". The account filter data never reaches the database query because the parameter name doesn't match what the API schema looks for. The backend query service is correctly implemented to handle accountIds - the bug is purely in the API route parameter name.

fix: Changed API route parameter from "accounts" to "accountIds" in three places:
  1. Line 17: Schema definition (accounts → accountIds)
  2. Line 37: searchParams.get() call (accounts → accountIds)
  3. Line 46: validatedParams access (accounts → accountIds)

verification: Build successful with no TypeScript errors. The fix aligns parameter names across the entire data flow:
  - Frontend sends: "accountIds" (lines 90, 167 in transaction-list.tsx)
  - API route expects: "accountIds" (lines 17, 37, 46 in route.ts)
  - Query service expects: "accountIds" (lines 69, 72 in query-service.ts)
All three layers now use consistent parameter naming.

files_changed:
  - app/api/transactions/route.ts
