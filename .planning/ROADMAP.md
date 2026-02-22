# Roadmap: Budget Tracker

## Overview

This roadmap delivers a personal budget tracker that automatically imports bank transactions via Akahu and categorizes them with rules. The journey progresses from foundation (proper money handling, banking abstraction, immutable transactions) through transaction import and management, to categorization and reporting. Each phase builds on the previous, following architectural dependencies: foundation enables import, import enables categorization, categorization enables reporting. The result replaces manual spreadsheet tracking with automated data flow and clear spending visibility.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Foundation** - Establish architecture patterns that prevent rewrites
- [ ] **Phase 2: Banking Integration** - Connect to Akahu and sync transactions
- [x] **Phase 3: Transaction Management** - Display, search, and manage imported transactions (completed 2026-02-19)
- [x] **Phase 4: Categorization** - Rules-based auto-categorization with manual override (completed 2026-02-19)
- [x] **Phase 5: Reporting** - Monthly spending breakdown and insights (completed 2026-02-20)
- [x] **Phase 6: Tech Debt Cleanup** - Remove dead code, fix cache invalidation, clean orphaned files (completed 2026-02-22)

## Phase Details

### Phase 1: Foundation
**Goal**: Establish core architecture patterns (banking abstraction, proper money handling, immutable transactions, simple auth) that prevent the three most common rewrite triggers
**Depends on**: Nothing (first phase)
**Requirements**: FNDN-01, FNDN-02, FNDN-03, FNDN-04, FNDN-05
**Success Criteria** (what must be TRUE):
  1. App starts via single Docker Compose command (docker-compose up)
  2. Money amounts are stored as integer cents and displayed correctly with decimal precision
  3. Banking provider abstraction exists (IBankingProvider interface with AkahuAdapter)
  4. Single user can log in and access authenticated pages
  5. Database schema supports immutable transactions with user overlay layer
**Plans**: 3 plans

Plans:
- [ ] 01-01-PLAN.md — Docker + Next.js Foundation (Wave 1)
- [ ] 01-02-PLAN.md — Database Schema + Money Handling (Wave 2)
- [ ] 01-03-PLAN.md — Banking Abstraction + Auth Scaffold (Wave 2)

### Phase 2: Banking Integration
**Goal**: Connect to Akahu using single-app mode (app token + user token), sync transactions from all accounts, display balances and sync status
**Depends on**: Phase 1
**Requirements**: BANK-01, BANK-02, BANK-03, BANK-04, BANK-05
**Success Criteria** (what must be TRUE):
  1. User configures Akahu credentials via environment variables (app token + user token)
  2. App connects to Akahu and lists all user's connected bank accounts
  3. App imports transactions from all accounts automatically on schedule
  4. User sees current balance for each account
  5. User sees last sync time and can manually trigger sync for any account
**Plans**: 2 plans

Plans:
- [ ] 02-01-PLAN.md — Sync service, scheduler, and API routes (Wave 1)
- [ ] 02-02-PLAN.md — Accounts dashboard UI with sync controls (Wave 2)

### Phase 02.1: UI/UX Polish (INSERTED)

**Goal:** Transform Phase 2's working dashboard into a polished, professional UI with a reusable design system (design tokens, responsive navigation, dark/light mode, Mercury-inspired aesthetic)
**Depends on:** Phase 2
**Plans:** 3/3 plans complete

Plans:
- [ ] 02.1-01-PLAN.md — Tailwind CSS + design tokens + theme infrastructure (Wave 1)
- [ ] 02.1-02-PLAN.md — App shell with sidebar navigation + mobile bottom tabs (Wave 2)
- [ ] 02.1-03-PLAN.md — Dashboard component restyling + visual verification (Wave 3)

### Phase 3: Transaction Management
**Goal**: Display all imported transactions with search/filter, note editing, deduplication logging, and transfer detection with confidence scoring
**Depends on**: Phase 2
**Requirements**: TXNS-01, TXNS-02, TXNS-03, TXNS-05, TXNS-06, TXNS-07

NOTE: TXNS-04 (manual transaction entry) has been REMOVED per context decisions. All transactions come from bank sync only.

**Success Criteria** (what must be TRUE):
  1. User views list of all transactions across accounts with virtualized infinite scroll
  2. User searches transactions by merchant, amount, or date range with instant filtering
  3. User filters transactions by account or date range with URL-persisted state
  4. User edits notes on any transaction with autosave
  5. App logs duplicate skip events during sync for tracking
  6. App identifies transfers between user's own accounts with confidence scoring
**Plans**: 8 plans

Plans:
- [ ] 03-01-PLAN.md — Backend services: query, transfer detection, server actions, API (Wave 1)
- [ ] 03-02-PLAN.md — Transaction list page with virtualized scroll, card rows, inline detail (Wave 2)
- [ ] 03-03-PLAN.md — Search/filter UI with URL state, summary bar, transfer display (Wave 2)
- [ ] 03-04-PLAN.md — Gap closure: fix row expansion morph + dynamic summary bar (Wave 3)
- [ ] 03-05-PLAN.md — Gap closure: fix sticky date headers + scroll direction (Wave 3)
- [ ] 03-06-PLAN.md — Gap closure: fix search input focus loss + filter bar layout collapse (Wave 4)
- [ ] 03-07-PLAN.md — Gap closure: fix virtualizer row gaps + pinned date header accuracy (Wave 4)
- [ ] 03-08-PLAN.md — Gap closure: fix virtualizer measure() cache wipe + scroll container unmount (Wave 5)

### Phase 4: Categorization
**Goal**: Enable users to categorize transactions manually or via priority-ordered rules, with default category hierarchy for NZ users
**Depends on**: Phase 3
**Requirements**: CATG-01, CATG-02, CATG-03, CATG-04, CATG-05, CATG-06
**Success Criteria** (what must be TRUE):
  1. App provides default category hierarchy (income/expense with 10-15 top-level categories)
  2. User assigns category to any transaction manually
  3. User creates, edits, and archives custom categories
  4. User defines categorization rules (if merchant contains X, assign category Y)
  5. New transactions are auto-categorized by rules in priority order
  6. User reorders rule priority to control which rule wins for ambiguous match
**Plans**: 4 plans

Plans:
- [ ] 04-01-PLAN.md — Schema migration, seed update, categorization engine + sync integration (Wave 1)
- [ ] 04-02-PLAN.md — Categories page with category/rule CRUD and drag-and-drop reorder (Wave 2)
- [ ] 04-03-PLAN.md — Transaction UI: category badge, picker, filter integration (Wave 3)
- [ ] 04-04-PLAN.md — Gap closure: fix seed on startup, rule list reactivity, picker clipping (Wave 4)

### Phase 5: Reporting
**Goal**: Provide monthly spending breakdown by category and month-over-month comparison to answer "where is my money going"
**Depends on**: Phase 4
**Requirements**: REPT-01, REPT-02
**Success Criteria** (what must be TRUE):
  1. User views monthly spending breakdown by category (chart and table)
  2. User compares current month spending to previous month
  3. User filters reports by date range
  4. Reports exclude transfers and only show categorized spending
**Plans**: 3 plans

Plans:
- [ ] 05-01-PLAN.md — Data layer + page foundation (Wave 1)
- [ ] 05-02-PLAN.md — Charts + category breakdown (Wave 2)
- [ ] 05-03-PLAN.md — Gap closure: fix uncategorized "View all" link filtering (Wave 3)

### Phase 6: Tech Debt Cleanup
**Goal**: Remove dead code, orphaned files, and fix minor integration issues identified by v1.0 milestone audit
**Depends on**: Phase 5
**Requirements**: None (all requirements already satisfied — this is cleanup only)
**Gap Closure**: Closes integration gaps from v1.0 audit
**Success Criteria** (what must be TRUE):
  1. No orphaned/dead files remain (currency.ts, transaction-detail.tsx, use-media-query.ts removed)
  2. TransferConfirmBanner dead code removed
  3. assignCategory calls revalidatePath('/reports') for cross-page cache consistency
  4. SSR initial load respects searchParams to prevent unfiltered flash
**Plans**: 1 plan

Plans:
- [ ] 06-01-PLAN.md — Delete orphaned files, remove TransferConfirmBanner, add revalidatePath('/reports'), fix SSR filter flash (Wave 1)

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 0/? | Not started | - |
| 2. Banking Integration | 0/2 | Not started | - |
| 3. Transaction Management | 7/8 | Complete    | 2026-02-19 |
| 4. Categorization | 3/4 | In Progress | - |
| 5. Reporting | 3/3 | Complete   | 2026-02-22 |
| 6. Tech Debt Cleanup | 1/1 | Complete   | 2026-02-22 |
