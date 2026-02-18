---
phase: 03-transaction-management
plan: 04
subsystem: transaction-ui
tags: [gap-closure, uat-fixes, virtualization, reactive-ui]
requires: [03-01, 03-02, 03-03]
provides: [morph-expansion, dynamic-summary]
affects: [transaction-list, transaction-row, api-transactions]
tech-stack:
  added: []
  patterns: [component-morphing, reactive-state-management, dynamic-measurement]
key-files:
  created: []
  modified:
    - app/(authenticated)/transactions/components/transaction-row.tsx
    - app/(authenticated)/transactions/components/transaction-list.tsx
    - app/(authenticated)/transactions/page.tsx
    - app/api/transactions/route.ts
decisions:
  - Merged TransactionDetail into TransactionRow for true in-place morphing
  - Used dynamic measurement (virtualizer.measureElement) for accurate row heights
  - Summary fetched only on initial API call (not pagination) to reduce queries
  - SummaryBar moved inside TransactionList for component-level reactive updates
metrics:
  duration: 4
  tasks: 2
  commits: 2
  files: 4
completed: 2026-02-18
---

# Phase 03 Plan 04: Transaction Row Morphing and Dynamic Summary

Transaction rows now morph seamlessly between compact and expanded states without content duplication, and the summary bar updates reactively with every filter change using client-side state management.

## Objective Achieved

Fixed two major UAT failures blocking Phase 3 approval:
1. Transaction expansion no longer clips content or duplicates merchant/amount/date
2. Summary bar updates count and totals whenever search or account filters change

## Tasks Completed

### Task 1: Unified Morph Expansion for Transaction Rows
**Commit:** `03d43c5`

**Problem:** TransactionRow rendered compact view only, TransactionDetail rendered separately below, duplicating merchant/amount/date. estimateSize returned 360px but actual content was 500px+, causing clipping by next virtual row.

**Solution:** Merged TransactionDetail content INTO TransactionRow to create single component that morphs between states:
- Compact state: h-10 icon, merchant name, date, account badge, amount
- Expanded state: h-12 icon, merchant as heading, full datetime, account, bank description, amount (larger), transfer indicator, notes textarea, transfer toggle
- Added `onClick` stop propagation on interactive elements (textarea, toggle) to prevent collapse
- Removed separate TransactionDetail render from transaction-list
- Updated estimateSize from 360px to 500px for expanded rows
- Added dynamic measurement with `virtualizer.measureElement` and `data-index` for accurate heights
- Kept `virtualizer.measure()` on expandedId change for immediate recalculation

**Files Modified:**
- `app/(authenticated)/transactions/components/transaction-row.tsx`: Merged expanded view, added notes/transfer state management
- `app/(authenticated)/transactions/components/transaction-list.tsx`: Removed TransactionDetail import and render, updated estimateSize, added measureElement

**UX Impact:** Clicking a transaction row now transforms it in place — icon grows, merchant name becomes heading, details appear below without duplicating existing info. Notes and transfer toggle are accessible without clipping.

### Task 2: Dynamic Summary Bar that Updates with Filters
**Commit:** `db5a58f`

**Problem:** Summary fetched once server-side with empty params in page.tsx. SummaryBar received static props. When client-side filters changed and transactions re-fetched, summary was never re-fetched.

**Solution:** Made summary dynamic and reactive:
- API route now includes summary in response alongside transactions
- Summary fetched with same filter params (search, accountIds, dateFrom, dateTo, transfersOnly)
- Summary only included on initial fetch (cursor=null), not pagination requests
- TransactionList manages summary state with `useState(summary)`
- Summary updated from API response in filter useEffect
- SummaryBar moved inside TransactionList for direct prop updates
- Page.tsx simplified by removing top-level SummaryBar

**Files Modified:**
- `app/api/transactions/route.ts`: Import getTransactionSummary, fetch and include in response
- `app/(authenticated)/transactions/components/transaction-list.tsx`: Add summary state, update from API, render SummaryBar
- `app/(authenticated)/transactions/page.tsx`: Remove SummaryBar import and render

**UX Impact:** Summary bar now updates count, total income, and total expenses instantly when filters are applied. Initial page load shows server-rendered summary, subsequent filter changes trigger client-side summary re-fetch.

## Deviations from Plan

None — plan executed exactly as written.

## Key Decisions

1. **Component morphing over separate views**: Merged TransactionDetail into TransactionRow to create true morphing behavior. Alternative was to keep separate and hide/show, but that wouldn't give the smooth transition UX.

2. **Dynamic measurement over fixed estimates**: Added `virtualizer.measureElement` with fallback estimates. Fixed 500px works for most cases, but dynamic measurement handles edge cases (long notes, variable content) correctly.

3. **Summary on initial fetch only**: Including summary on every pagination request would triple query count. Since summary represents ALL matching transactions (not just current page), fetching on initial load and filter changes is sufficient.

4. **SummaryBar inside TransactionList**: Moved SummaryBar into TransactionList instead of prop-drilling summary state back up to page.tsx. Simpler data flow, fewer props, component owns its reactive state.

## Verification Results

1. TypeScript compilation passes with no errors
2. Transaction row click morphs in place (verified code structure)
3. Expanded row includes notes textarea and transfer toggle without content duplication
4. Summary bar updates when filters change (verified API integration and state management)
5. No separate TransactionDetail render (removed from transaction-list)

## Technical Notes

**Virtualization with Dynamic Heights:**
- `estimateSize` provides fallback heights (48 headers, 96 compact, 500 expanded)
- `measureElement` + `data-index` enables actual DOM measurement
- `virtualizer.measure()` called on expandedId change forces recalculation
- Prevents clipping and incorrect scroll positioning

**Summary Query Strategy:**
- Summary fetched server-side for SSR (initial page load)
- Summary re-fetched client-side when filters change
- Pagination doesn't re-fetch summary (totals don't change with pagination)
- Summary uses same buildWhereClause as transaction query for consistency

**Component Architecture:**
- TransactionRow: owns compact/expanded rendering, notes state, transfer toggle
- TransactionList: owns summary state, fetches and updates from API
- SummaryBar: pure presentation component (receives props, no state)
- Page: orchestrates initial data fetch, passes to TransactionList

## Files Modified

| File | Lines Changed | Purpose |
|------|---------------|---------|
| transaction-row.tsx | +272, -38 | Merged expanded view into row component |
| transaction-list.tsx | +10, -6 | Removed TransactionDetail, updated estimateSize, added summary state |
| page.tsx | -10, +0 | Removed top-level SummaryBar |
| route.ts | +21, -2 | Added summary fetch and response inclusion |

## Impact on Codebase

**Positive:**
- Simpler component tree (one less component in render)
- True morphing UX matches Mercury/Wise style
- Reactive summary updates enhance UX (immediate feedback)
- Accurate virtualization prevents clipping bugs

**Neutral:**
- TransactionRow is larger (~350 lines) but still focused on single responsibility
- Summary queries add minimal overhead (only on filter change, not pagination)

**Dependencies:**
- Existing: useDebouncedValue, updateTransactionNotes, toggleTransferStatus actions
- No new dependencies added

## Self-Check: PASSED

**Created files exist:**
- N/A (no new files created)

**Modified files exist:**
- FOUND: app/(authenticated)/transactions/components/transaction-row.tsx
- FOUND: app/(authenticated)/transactions/components/transaction-list.tsx
- FOUND: app/(authenticated)/transactions/page.tsx
- FOUND: app/api/transactions/route.ts

**Commits exist:**
- FOUND: 03d43c5 (Task 1: unified morph expansion)
- FOUND: db5a58f (Task 2: dynamic summary bar)

All claimed files and commits verified successfully.

## Next Steps

This plan completes the gap closure for UAT failures. The remaining plan (03-05) addresses the final two UAT issues (scroll behavior for search/filter bar and account filter parameter mismatch). After 03-05, Phase 3 transaction management will be fully complete and UAT-approved.
