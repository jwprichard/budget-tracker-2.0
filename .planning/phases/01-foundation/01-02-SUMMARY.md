---
phase: 01-foundation
plan: 02
subsystem: data
tags: [prisma, postgresql, money, decimal.js, dinero.js, seed-data]

# Dependency graph
requires:
  - phase: 01-foundation
    plan: 01
    provides: Docker development environment with PostgreSQL
provides:
  - Prisma schema with financial data models (User, Account, Transaction, TransactionOverlay, Category)
  - Money handling utilities using decimal.js and dinero.js for precision
  - Seed script with 16 NZ categories and 50 sample transactions
  - Database migrations applied and schema validated
affects: [03-api, transactions, categories, accounts]

# Tech tracking
tech-stack:
  added: [prisma-schema, decimal.js@10, dinero.js@2.0.0-alpha.16, @faker-js/faker@9]
  patterns: [immutable-transactions, transaction-overlay, money-as-bigint-cents, prisma-singleton]

key-files:
  created:
    - prisma/schema.prisma
    - prisma/seed.ts
    - src/lib/db.ts
    - src/domain/money/currency.ts
  modified:
    - package.json

key-decisions:
  - "Transaction.amountCents as BigInt for integer cents storage (prevents float errors)"
  - "TransactionOverlay as separate table preserves transaction immutability"
  - "Money arithmetic uses decimal.js and dinero.js (no JavaScript float operators)"
  - "Seed script uses realistic NZ merchants and categories from CONTEXT.md"

patterns-established:
  - "Immutable transaction pattern: original data never modified, user changes in overlay"
  - "Money type: { amountCents: bigint, currency: string }"
  - "All money conversions use decimal.js to avoid precision loss"
  - "Prisma client singleton pattern for Next.js hot reload support"

requirements-completed: [FNDN-02, FNDN-05]

# Metrics
duration: 4min
completed: 2026-02-17
---

# Phase 01 Plan 02: Database Schema with Money Handling Summary

**Prisma schema with immutable transaction pattern, BigInt money storage, decimal.js arithmetic, and NZ seed data**

## Performance

- **Duration:** 4 minutes
- **Started:** 2026-02-17T16:26:19Z
- **Completed:** 2026-02-17T16:31:10Z
- **Tasks:** 3 completed
- **Files created:** 4

## Accomplishments

- Prisma schema defines 5 models with proper relations and indexes
- Money stored as BigInt cents to prevent floating-point errors
- Immutable transaction pattern with separate overlay for user modifications
- Money utilities provide safe arithmetic using decimal.js and dinero.js
- Seed script populates realistic NZ data for development
- Database migration applied successfully

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Prisma schema with financial data models** - `07be0a3` (feat)
2. **Task 2: Create money handling utilities with decimal.js** - `415f725` (feat)
3. **Task 3: Create seed script with NZ categories and sample transactions** - `2685764` (feat)

## Files Created/Modified

### Created

- `prisma/schema.prisma` - Database schema with User, Account, Transaction, TransactionOverlay, Category models
  - Transaction.amountCents as BigInt for integer cents
  - TransactionOverlay separate table for user modifications (notes, category, hidden, transfer flags)
  - Account model supports Akahu API integration
  - Category model with hierarchy support and default NZ categories
  - Proper indexes on foreign keys and query patterns

- `src/lib/db.ts` - Prisma client singleton for Next.js
  - Prevents multiple client instances during hot reload
  - Development logging enabled for SQL queries
  - Global singleton pattern using globalThis

- `src/domain/money/currency.ts` - Money handling utilities
  - Money type: `{ amountCents: bigint, currency: string }`
  - `formatMoney()`: Format as "NZD 123.45" using dinero.js
  - `addMoney()`, `subtractMoney()`, `multiplyMoney()`: Safe arithmetic
  - `dollarsToCents()`: Convert decimal to BigInt cents using decimal.js
  - `centsToDollars()`: Convert BigInt cents to decimal string
  - All functions tested and verified

- `prisma/seed.ts` - Development seed data script
  - 12 NZ expense categories (Groceries, Transport, Dining, Utilities, etc.)
  - 4 income categories (Salary, Interest, Refunds, Other Income)
  - 1 default user (user@localhost)
  - 1 sample account (ANZ Checking, $4,500 balance)
  - 50 realistic NZ transactions with merchants like Countdown, BP, Spark, Hell Pizza
  - Uses @faker-js/faker for realistic data generation

### Modified

- `package.json` - Added prisma.seed configuration for tsx execution

## Decisions Made

**BigInt for money storage:** Following financial best practices, all money amounts are stored as BigInt integer cents. This completely eliminates floating-point precision errors that plague financial applications. Combined with decimal.js for arithmetic, this ensures accurate money calculations.

**Immutable transaction pattern:** Transactions from Akahu API are stored as immutable records. User modifications (notes, category assignments, hidden/transfer flags) are stored in a separate TransactionOverlay table with a one-to-one relationship. This preserves the original API data for auditing while allowing user customization.

**dinero.js for formatting:** While decimal.js handles arithmetic, dinero.js provides currency-aware formatting and operations. This gives us the best of both worlds: precise calculations and proper currency display.

**NZ-specific seed data:** Seed script includes realistic NZ merchants (Countdown, New World, BP, Z Energy, Spark, Hell Pizza) and categories matching the user's local context from CONTEXT.md.

## Deviations from Plan

None - plan executed exactly as written.

## Schema Verification

**Database validation:**
```
✅ Prisma schema validated successfully
✅ Database schema created without errors
✅ Prisma client generated successfully
```

**Data verification:**
```
✅ 1 user created (user@localhost)
✅ 16 categories (12 expense + 4 income, all marked as default)
✅ 1 account (ANZ Checking, balance: 450000n cents = $4,500.00)
✅ 50 transactions with NZ merchants
✅ All amountCents values stored as BigInt type
✅ TransactionOverlay table exists (empty, ready for user modifications)
```

**Money utilities verification:**
```
✅ dollarsToCents(0.01) => 1n
✅ dollarsToCents(123.45) => 12345n
✅ centsToDollars(12345n) => "123.45"
✅ addMoney({ amountCents: 10000n, currency: 'NZD' }, { amountCents: 2345n, currency: 'NZD' }) => { amountCents: 12345n, currency: 'NZD' }
✅ subtractMoney works correctly
✅ formatMoney({ amountCents: 12345n, currency: 'NZD' }) => "NZD 123.45"
```

## Next Phase Readiness

✅ **Ready for Phase 01 Plan 03 (Akahu API Integration)**
- Database schema complete with Account and Transaction models
- Money utilities ready for API response parsing
- Prisma client configured and working
- Seed data provides test baseline
- No blockers

---
*Phase: 01-foundation*
*Completed: 2026-02-17*

## Self-Check: PASSED

**Files verified:**
- ✓ prisma/schema.prisma (119 lines)
- ✓ src/lib/db.ts (16 lines)
- ✓ src/domain/money/currency.ts (111 lines)
- ✓ prisma/seed.ts (155 lines)
- ✓ package.json (prisma.seed field added)

**Commits verified:**
- ✓ 07be0a3 (Task 1: Prisma schema with financial data models)
- ✓ 415f725 (Task 2: Money handling utilities with decimal.js)
- ✓ 2685764 (Task 3: Seed script with NZ categories and transactions)

**Database verified:**
- ✓ Schema applied successfully
- ✓ 16 categories created
- ✓ 1 user, 1 account, 50 transactions seeded
- ✓ BigInt types working correctly
