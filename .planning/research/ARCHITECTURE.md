# Architecture Research: Personal Budget Tracker

**Domain:** Personal finance / budget tracking
**Researched:** 2026-02-17
**Confidence:** MEDIUM

## System Overview

```
┌─────────────────────────────────────────────────────┐
│                    Web Browser                       │
│  ┌───────────────────────────────────────────────┐  │
│  │           Next.js Frontend (React)             │  │
│  │  Dashboard │ Transactions │ Categories │ Rules │  │
│  └──────────────────────┬────────────────────────┘  │
└─────────────────────────┼───────────────────────────┘
                          │ Server Actions / API Routes
┌─────────────────────────┼───────────────────────────┐
│              Next.js Backend                         │
│  ┌──────────────────────┴────────────────────────┐  │
│  │              Domain Services                   │  │
│  │  TransactionService │ CategoryService │ etc.   │  │
│  └──────┬───────────────────────────┬────────────┘  │
│         │                           │                │
│  ┌──────┴──────┐          ┌────────┴─────────┐     │
│  │  Prisma ORM │          │ Banking Adapter   │     │
│  │  (DB Layer) │          │ Layer (Provider   │     │
│  │             │          │  Interface)       │     │
│  └──────┬──────┘          └────────┬─────────┘     │
└─────────┼──────────────────────────┼────────────────┘
          │                          │
    ┌─────┴─────┐           ┌───────┴────────┐
    │ PostgreSQL │           │   Akahu API    │
    │  Database  │           │  (NZ Banking)  │
    └───────────┘           └────────────────┘
```

## Core Components

### 1. Banking Provider Abstraction
**Boundary:** Translates external banking APIs into internal domain models
**Talks to:** Akahu API (external), TransactionService (internal)

```typescript
interface IBankingProvider {
  getAccounts(): Promise<InternalAccount[]>
  getTransactions(accountId: string, since: Date): Promise<InternalTransaction[]>
  getBalances(): Promise<AccountBalance[]>
  refreshConnection(): Promise<void>
}

class AkahuAdapter implements IBankingProvider { ... }
// Future: class PlaidAdapter implements IBankingProvider { ... }
```

**Critical:** All domain logic works with `InternalTransaction`, never `AkahuTransaction`. This is the most important architectural boundary.

### 2. Sync Engine
**Boundary:** Manages transaction import scheduling and deduplication
**Talks to:** Banking Provider (upstream), Transaction Store (downstream)

- Scheduled or manual sync trigger
- Incremental sync (last sync timestamp per account)
- Deduplication via composite key (date + amount + merchant + account)
- Pending → posted transaction matching
- Rate limit handling with exponential backoff
- Sync status tracking per account

### 3. Transaction Store
**Boundary:** Persistence layer for financial data
**Talks to:** PostgreSQL via Prisma

- Immutable raw transaction records (never edited, only annotated)
- User overlay layer (custom names, notes, manual category overrides)
- Audit trail (who changed what, when)
- Soft deletes only (hide, never remove financial records)

### 4. Categorization Engine
**Boundary:** Assigns categories to transactions
**Talks to:** Transaction Store (reads transactions), Rule Store (reads rules)

- Priority-ordered rule evaluation (first match wins)
- Rule types: exact match, contains, regex, amount range
- Manual override always wins over rules
- "Remember this" creates new rule from manual categorization
- Bulk re-categorization when rules change

### 5. Category System
**Boundary:** Manages category hierarchy and budgets
**Talks to:** Transaction Store (for spending calculations)

- Categories as data (database table), not code enums
- Parent/child hierarchy (max 3 levels)
- Default seed categories, user-customizable
- Income vs expense type
- Archive (not delete) for categories with history

### 6. API Layer (Next.js Server Actions / Route Handlers)
**Boundary:** Request handling, auth, validation
**Talks to:** All domain services

- Input validation with Zod schemas
- Auth middleware (simple for v1, extensible)
- Error handling and response formatting

### 7. Frontend (React / Next.js App Router)
**Boundary:** User interface
**Talks to:** API layer via server actions and TanStack Query

Key views:
- **Dashboard:** Account balances, recent transactions, spending summary
- **Transactions:** Filterable list, category assignment, search
- **Categories:** Manage hierarchy, view spending per category
- **Rules:** Create/edit/order categorization rules
- **Accounts:** Connected accounts, sync status, re-auth

## Data Flow

### Transaction Import Flow
```
1. Sync trigger (scheduled or manual)
2. Banking Provider → fetch new transactions since last sync
3. Sync Engine → deduplicate against existing records
4. Transaction Store → persist raw immutable records
5. Categorization Engine → apply rules to uncategorized transactions
6. Frontend → display new transactions with categories
```

### Categorization Flow
```
1. New uncategorized transaction arrives
2. Categorization Engine loads rules (priority order)
3. First matching rule assigns category
4. If no rule matches → "Uncategorized"
5. User can manually override → creates overlay record
6. Optional: "Remember this" → new rule created from override
```

### Budget Tracking Flow (v2)
```
1. User sets budget per category per month
2. As transactions are categorized, spending totals update
3. Dashboard shows progress bars (spent vs budgeted)
4. Alerts when approaching/exceeding limits
```

## Data Model (Key Entities)

```
Account
├── id, externalId (Akahu ID), provider
├── name, type (checking/savings/credit)
├── currency (NZD default, extensible)
├── lastSyncAt, syncStatus
└── balance, balanceUpdatedAt

Transaction (immutable raw record)
├── id, externalId (Akahu ID)
├── accountId → Account
├── date, amount (integer cents), currency
├── merchantName, description
├── type (debit/credit), status (pending/posted)
├── importedAt, rawData (JSON — full API response)
└── hash (composite dedup key)

TransactionOverlay (user modifications)
├── transactionId → Transaction
├── customName, notes
├── categoryId → Category (manual override)
├── isHidden, isTransfer
└── updatedAt

Category
├── id, name, type (income/expense)
├── parentId → Category (self-referential)
├── icon, color
├── isArchived, sortOrder
└── isDefault (seed categories)

CategorizationRule
├── id, name, priority (lower = higher priority)
├── matchField (merchantName/description)
├── matchType (exact/contains/regex)
├── matchValue
├── categoryId → Category
└── isActive, createdFromTransactionId

Budget (v2)
├── categoryId → Category
├── month (YYYY-MM), amount (integer cents)
└── rollover (boolean)
```

**Key design decisions:**
- Amounts stored as integer cents (avoid float precision issues)
- Every amount has associated currency code
- Transactions immutable — overlays for user changes
- External IDs stored separately from internal IDs
- Raw API response preserved in JSON for debugging

## Suggested Build Order

### Phase 1: Foundation
- Project scaffolding (Next.js, Prisma, PostgreSQL, Docker)
- Database schema (Account, Transaction, TransactionOverlay)
- Banking provider interface + Akahu adapter
- Basic auth (single user)

### Phase 2: Transaction Import
- Sync engine with deduplication
- Transaction list UI with filtering
- Account connection flow
- Manual transaction entry

### Phase 3: Categorization
- Category data model + seed categories
- Rule engine (evaluation, priority)
- Category assignment UI
- "Remember this" rule creation

### Phase 4: Reporting & Polish
- Monthly spending breakdown
- Account balances dashboard
- Sync status indicators
- Error handling and edge cases

### Phase 5+ (v2): Enhancement
- Budget setting and tracking
- Trend charts
- Net worth tracking
- Smart categorization

## Deployment Architecture

### Local (v1)
```
Docker Compose:
├── app (Next.js)
├── db (PostgreSQL)
└── .env (Akahu keys, DB credentials)
```

### Self-Hosted (v1.5)
```
Same Docker Compose on VPS/home server
+ Reverse proxy (Caddy/nginx)
+ HTTPS via Let's Encrypt
+ Automated backups (pg_dump cron)
```

### Cloud (future)
```
Vercel (app) + managed PostgreSQL (Supabase/Neon)
+ Proper secret management
+ Multi-user auth upgrade
```

---

**Confidence:** MEDIUM — based on standard patterns for financial web applications and the specific Akahu/NZ banking context.
