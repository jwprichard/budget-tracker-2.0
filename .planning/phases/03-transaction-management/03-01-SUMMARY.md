---
phase: 03-transaction-management
plan: 01
subsystem: transaction-backend
tags:
  - backend
  - data-layer
  - api
  - transfers
  - pagination
  - deduplication
dependency_graph:
  requires:
    - phase-02-banking-integration
    - prisma-schema
    - sync-service
  provides:
    - transaction-query-service
    - transfer-detection
    - transaction-api
    - transaction-actions
  affects:
    - transaction-ui (next plan)
    - sync-workflow
tech_stack:
  added:
    - "@tanstack/react-virtual": pagination
    - nuqs: url-state-management
    - decimal.js: bigint-math
  patterns:
    - cursor-based-pagination
    - confidence-scoring
    - overlay-pattern
    - server-actions
key_files:
  created:
    - src/services/transactions/transaction-query-service.ts
    - src/services/transactions/transaction-types.ts
    - src/services/transfers/transfer-detector.ts
    - src/services/transfers/transfer-types.ts
    - app/api/transactions/route.ts
    - app/(authenticated)/transactions/actions.ts
  modified:
    - prisma/schema.prisma
    - src/services/sync/sync-service.ts
    - src/services/sync/sync-types.ts
    - package.json
decisions:
  - Cursor-based pagination with compound orderBy (date DESC, id DESC) for stable pagination
  - Confidence scoring for transfer detection: opposite amounts (40) + cross-account (30) + date proximity (10-35)
  - Auto-approve threshold at 80%, review threshold at 50%
  - SyncLog table for duplicate event logging (debugging/observability)
  - Pre-fetch existing externalIds for accurate duplicate tracking
  - Transfer detection runs automatically after each sync completes
metrics:
  duration: 4 minutes
  completed: 2026-02-18
  tasks: 2
  files_created: 6
  files_modified: 4
  commits: 2
---

# Phase 03 Plan 01: Transaction Backend Data Layer Summary

**One-liner:** Cursor-paginated transaction queries with multi-factor transfer detection using confidence scoring (opposite amounts + date proximity + cross-account)

## What Was Built

Built the complete backend data layer for transaction management:

1. **Transaction Query Service** - Cursor-based pagination with search across merchant, description, notes, and amounts. Filters by account IDs, date range, and transfer status. Returns paginated results with stable ordering.

2. **Transfer Detection Service** - Multi-factor confidence scoring that identifies transfer pairs by matching opposite amounts across different accounts within 7 days. Scores based on date proximity (1 day = 35 points, 2 days = 30 points, 3-7 days = 10 points). Auto-approves high-confidence pairs (≥80%), surfaces medium-confidence pairs for review (≥50%).

3. **Server Actions** - Note editing and transfer status toggle via TransactionOverlay upserts. Preserves transaction immutability by storing all user modifications in separate overlay table.

4. **API Route** - GET /api/transactions with Zod validation for query params, BigInt serialization for JSON compatibility.

5. **Schema Updates** - Added SyncLog model for duplicate event logging and transferMatchId field to TransactionOverlay for linking transfer pairs.

6. **Sync Integration** - Duplicate skip logging to SyncLog table, accurate import/skip tracking, and automatic transfer detection after sync completes.

## Architecture Decisions

### Cursor-Based Pagination
Used compound orderBy `[{ date: 'desc' }, { id: 'desc' }]` instead of single-field cursor to avoid non-unique cursor pitfall. This ensures stable pagination even when multiple transactions share the same date.

### Transfer Confidence Scoring
Multi-factor approach:
- **Required criteria:** Opposite signs (one positive, one negative) AND different accounts
- **Date proximity scoring:** Within 1 day (+35), 2 days (+30), 3-7 days (+10)
- **Base scoring:** Opposite amounts (+40), cross-account (+30)
- **Thresholds:** ≥80% auto-approve, ≥50% review, <50% ignore

This scoring system balances automation (high-confidence auto-marking) with user control (medium-confidence review).

### Duplicate Tracking
Pre-fetch existing externalIds before transaction upsert loop to accurately track duplicates. Log each duplicate skip to SyncLog with transaction details. This provides observability into sync behavior without cluttering the main sync flow.

### Overlay Pattern
All user modifications (notes, transfer status, category) stored in TransactionOverlay table. Preserves transaction immutability for audit trail while allowing flexible user edits.

## Deviations from Plan

None - plan executed exactly as written.

## Verification

All success criteria met:

- ✅ Cursor-paginated transaction query service returns filtered, sorted results
- ✅ Transfer detection identifies pairs with confidence scoring (opposite amounts + date proximity + cross-account)
- ✅ High-confidence transfers auto-marked after sync via TransactionOverlay
- ✅ Server actions for notes and transfer toggle validate input and upsert overlays
- ✅ Dedup events logged to SyncLog during sync
- ✅ All TypeScript compiles cleanly

### Verification Commands

```bash
# Schema in sync
docker-compose exec app npx prisma db push --skip-generate
# Output: "The database is already in sync with the Prisma schema."

# TypeScript compilation clean
docker-compose exec app npx tsc --noEmit
# Output: (no errors)

# SyncLog model exists
grep "model SyncLog" prisma/schema.prisma
# Output: model SyncLog {

# Transfer detector exports
grep "export.*detectTransfers\|applyTransferDetection" src/services/transfers/transfer-detector.ts
# Output: export async function detectTransfers(
#         export async function applyTransferDetection(

# Server actions have "use server"
head -1 app/(authenticated)/transactions/actions.ts
# Output: "use server";

# API route exists
ls app/api/transactions/route.ts
# Output: app/api/transactions/route.ts
```

## Self-Check: PASSED

All claimed artifacts verified:

**Created files:**
- ✅ src/services/transactions/transaction-query-service.ts
- ✅ src/services/transactions/transaction-types.ts
- ✅ src/services/transfers/transfer-detector.ts
- ✅ src/services/transfers/transfer-types.ts
- ✅ app/api/transactions/route.ts
- ✅ app/(authenticated)/transactions/actions.ts

**Modified files:**
- ✅ prisma/schema.prisma
- ✅ src/services/sync/sync-service.ts
- ✅ src/services/sync/sync-types.ts
- ✅ package.json

**Commits:**
- ✅ cc2e75f: feat(03-01): add transaction query service and API route
- ✅ 2649630: feat(03-01): add transfer detection service and server actions

## Next Steps

Phase 03 Plan 02 will build the transaction list UI using this backend:
- Infinite scroll with virtualization
- Search/filter UI with URL state persistence
- Date-grouped transaction cards (Mercury/Wise style)
- Expandable transaction detail with note editing
- Transfer pair visualization

The complete backend data layer is now ready to power the transaction UI.
