# Project Research Summary

**Project:** Budget Tracker 2.0
**Domain:** Personal finance / budget tracking (NZ-focused)
**Researched:** 2026-02-17
**Confidence:** MEDIUM

## Executive Summary

This project is a personal budget tracker with automated transaction import from NZ banks via Akahu API, rule-based categorization, and financial reporting. Expert consensus recommends a monolithic Next.js + PostgreSQL + Prisma stack with banking abstraction, decimal arithmetic for money, and immutable transaction records. The core architecture follows standard financial application patterns: import transactions, categorize with rules, report on spending.

The recommended approach prioritizes foundation-first development: establish proper money handling (integer cents + decimal.js), banking provider abstraction (never hardcode Akahu logic), and immutable transaction records before building user-facing features. This prevents the three most common rewrite triggers: float rounding errors, vendor lock-in, and data integrity issues. The V1 scope is deliberately narrow ("stop using spreadsheet"): auto-import + categorization + basic reporting, deferring budgets, forecasting, and ML-based categorization to v2+.

Key risks include naive duplicate detection (multiple transaction sources create phantom duplicates), improper money arithmetic (JavaScript floats will corrupt financial data), and Akahu vendor lock-in (no abstraction layer means painful rewrites). These are all mitigated through architectural decisions in Phase 1 before any transaction import begins. The research confidence is MEDIUM because it's based on domain knowledge and ecosystem patterns, not live API verification, but the patterns are well-established across YNAB, Mint, PocketSmith, and similar applications.

## Key Findings

### Recommended Stack

Next.js 15 (App Router) + TypeScript provides the full-stack foundation with API routes and frontend in a single deployable unit. PostgreSQL 16 with Prisma 6 ORM ensures ACID compliance for financial data, type-safe queries, and mature schema migrations. This stack supports local Docker deployment for v1, with clear upgrade paths to self-hosted or cloud deployment.

**Core technologies:**
- **Next.js 15 + TypeScript 5**: Full-stack React framework with App Router for modern patterns, single codebase simplicity, flexible deployment (Docker, Vercel, self-hosted)
- **PostgreSQL 16 + Prisma 6**: ACID compliance essential for financial data, JSON support for flexible metadata, type-safe migrations, excellent time-series query performance
- **decimal.js + dinero.js**: Arbitrary-precision decimal arithmetic to avoid float rounding errors (0.1 + 0.2 !== 0.3), store amounts as integer cents in DB
- **shadcn/ui + Tailwind CSS 4**: Copy-paste component library (you own the code, not a dependency), utility-first styling for fast iteration
- **TanStack Query + Zustand**: Client-side state management and data fetching with cache management, optimistic updates, background refetch
- **Recharts**: React-native charting for financial dashboards, lighter than D3 for this use case
- **NextAuth.js v5**: Simple credential auth for single user v1, OAuth providers ready for multi-user later
- **Akahu SDK**: Official TypeScript SDK for NZ banking, wrapped in abstraction layer to prevent vendor lock-in

**Critical exclusions:**
- NO MongoDB (financial data is inherently relational)
- NO JavaScript floats for money (use decimal.js + integer cents)
- NO hardcoded Akahu logic (use IBankingProvider interface from day one)

### Expected Features

Research identifies three tiers of features based on user expectations and competitive landscape.

**Must have (table stakes):**
- Auto-import transactions from 8+ bank accounts via Akahu (daily sync minimum)
- Transaction list with search/filter (date, amount, payee, category)
- Manual transaction entry for cash/missing imports
- Rule-based auto-categorization with pattern matching (payee contains X → category Y)
- Manual category assignment with bulk operations
- Account balances dashboard with sync status indicators
- Monthly spending breakdown by category
- Duplicate detection (composite key: date + amount + merchant + account)
- Encrypted API key storage (never plaintext)

**Should have (competitive differentiators):**
- Budget setting and tracking (spent vs budgeted per category)
- Trend charts over 3/6/12 months
- Net worth tracking (assets vs liabilities over time)
- Smart categorization with ML (learns from user's manual categorizations)
- Intelligent insights ("2x normal spending on dining this month")
- Subscription/recurring charge detection
- NZ-specific optimizations (tax year reporting April-March, NZ merchant defaults)
- Forecasting ("at this rate, month-end balance will be...")

**Defer (v2+):**
- Investment portfolio management (crowded market, distracts from core budgeting)
- Bill pay / payment initiation (massive regulatory burden)
- Credit score monitoring (expensive credit bureau integration)
- Tax preparation/filing (different product category, provide export instead)
- Social features (finance is private, low demand)
- Cryptocurrency tracking (volatile, niche, complex)

### Architecture Approach

The architecture follows standard financial application patterns with strong separation of concerns: banking provider abstraction translates external APIs to internal models, sync engine manages scheduling and deduplication, transaction store enforces immutability with user overlay layer, and categorization engine applies priority-ordered rules.

**Major components:**
1. **Banking Provider Abstraction** — IBankingProvider interface with AkahuAdapter implementation. All domain logic uses InternalTransaction models, never Akahu DTOs. This is the most critical architectural boundary for avoiding vendor lock-in.
2. **Sync Engine** — Manages incremental transaction import (last sync timestamp per account), deduplication via composite key (date + amount + merchant + account), pending → posted matching, rate limit handling with exponential backoff.
3. **Transaction Store** — Immutable raw transaction records (never edited, only annotated). User modifications create TransactionOverlay layer (custom names, notes, manual category overrides). Soft deletes only. Audit trail preserved.
4. **Categorization Engine** — Priority-ordered rule evaluation (first match wins). Rule types: exact match, contains, regex, amount range. Manual override always wins. "Remember this" creates new rule from manual categorization.
5. **Category System** — Categories as database table (not code enums), parent/child hierarchy (max 3 levels), default seed categories but user-customizable, archive (not delete) for categories with history.
6. **API Layer (Next.js)** — Server Actions and Route Handlers with Zod validation, auth middleware, error handling. Frontend uses TanStack Query for cache management.

**Key data model decisions:**
- Amounts stored as integer cents (avoid float precision issues)
- Every amount has associated currency code
- Transactions immutable — overlays for user changes
- External IDs stored separately from internal IDs
- Raw API response preserved in JSON for debugging

### Critical Pitfalls

Research identifies 6 critical pitfalls that cause rewrites if not addressed from the start.

1. **JavaScript float arithmetic for money** — 0.1 + 0.2 = 0.30000000000000004. Rounding errors compound across thousands of transactions. Prevention: store all amounts as integer cents, use decimal.js for arithmetic, use dinero.js for money objects, never use Number type for calculations. Must be correct from first transaction model.

2. **Hardcoding Akahu logic into core domain** — Akahu-specific logic spreads throughout codebase. When provider changes or API updates, massive rewrite required. Prevention: IBankingProvider interface from day one, all domain logic uses internal models never Akahu DTOs, AkahuAdapter translates between external and internal. Phase 1 architecture decision.

3. **Naive transaction duplicate detection** — Transactions duplicated when re-syncing, pending transitions to posted with different ID. Incorrect balances destroy user trust. Prevention: composite dedup key (date + amount + merchant + account), fuzzy matching for pending → posted, store external API ID separately from internal ID, test with real transaction history.

4. **Treating transactions as mutable** — Allow direct editing of imported transactions, users can't reconstruct what happened, reconciliation impossible. Prevention: imported transactions are immutable raw records, user modifications create overlay layer, store original API response + normalized transaction + user customizations separately, soft deletes only.

5. **Static category enums** — Categories hardcoded in code, users can't customize or split transactions, 40% ends up in "Other". Prevention: categories as database table, support hierarchy, allow creation/editing/archiving, default seed categories but user can modify.

6. **Storing credentials insecurely** — API keys in config files committed to git, tokens in plaintext. Prevention: environment variables for all secrets, .env in .gitignore, token refresh flow for Akahu OAuth, encrypted storage for tokens in database.

## Implications for Roadmap

Based on research, the project should follow a four-phase structure with an optional fifth phase for advanced features. The ordering is dictated by architectural dependencies: foundation must establish proper patterns before transaction import begins, categorization requires transactions to exist, reporting requires categorized transactions.

### Phase 1: Foundation & Banking Abstraction
**Rationale:** Establish the three patterns that are impossible to retrofit: banking provider abstraction (avoid Akahu lock-in), proper money handling (integer cents + decimal.js), and immutable transaction architecture. These foundational decisions prevent the most common rewrite triggers.

**Delivers:** Project scaffolding (Next.js, Prisma, PostgreSQL, Docker), database schema (Account, Transaction, TransactionOverlay, Category models), IBankingProvider interface with AkahuAdapter implementation, basic auth (single user), money handling utilities (decimal.js + dinero.js wrappers).

**Addresses features:** Secure credential storage, database foundation for all transaction features.

**Avoids pitfalls:** Hardcoding Akahu everywhere (pitfall #2), float money math (pitfall #1), mutable transactions (pitfall #4), static category enums (pitfall #5).

**Research flag:** Standard patterns well-documented, skip `/gsd:research-phase`.

### Phase 2: Transaction Import & Display
**Rationale:** Build the sync engine and transaction list UI once foundation is solid. This phase implements the core value proposition: "stop manually entering transactions from bank statements". Deduplication strategy must be correct from the start.

**Delivers:** Sync engine with incremental import (last sync timestamp per account), composite key deduplication (date + amount + merchant + account), pending → posted matching, transaction list UI with search/filter, account connection flow (Akahu OAuth), manual transaction entry form, account balances dashboard, sync status indicators.

**Addresses features:** Auto-import from 8+ accounts, transaction list with search/filter, manual transaction entry, account balances, duplicate detection.

**Avoids pitfalls:** Naive duplicate detection (pitfall #3), no pending handling, poor API rate limiting, no bulk operations.

**Research flag:** Needs shallow research on Akahu API specifics (OAuth flow, webhook patterns, rate limits). Consider `/gsd:research-phase` if Akahu SDK documentation is sparse.

### Phase 3: Categorization Engine
**Rationale:** With transactions flowing in, categorization is the second half of "stop using spreadsheet". Rule-based auto-categorization with manual override provides immediate value. ML-based categorization deferred to v2.

**Delivers:** Category seed data (NZ-specific defaults), rule engine with priority evaluation (exact match, contains, regex, amount range), category assignment UI (drag-drop or dropdown), bulk re-categorization, "remember this" rule creation from manual categorization, rule management UI (create, edit, reorder, disable).

**Addresses features:** Rule-based auto-categorization, manual category assignment, bulk operations, NZ-specific category defaults.

**Avoids pitfalls:** Static category enums (pitfall #5), over-engineered ML, no bulk operations.

**Research flag:** Standard patterns well-documented, skip `/gsd:research-phase`.

### Phase 4: Reporting & Polish
**Rationale:** With categorized transactions, basic reporting closes the loop on "stop using spreadsheet". Monthly spending breakdown and simple charts provide the insights that spreadsheets can't easily deliver.

**Delivers:** Monthly spending breakdown by category (pie/bar chart with Recharts), month-over-month comparison, income vs expense summary, transaction filtering by category, date range selector, CSV export.

**Addresses features:** Monthly spending breakdown, basic reporting, data export.

**Avoids pitfalls:** Transfers double-counting, brittle date/time handling.

**Research flag:** Standard patterns, skip `/gsd:research-phase`.

### Phase 5+ (Optional): Advanced Features
**Rationale:** V1 stops at "stop using spreadsheet". V2+ adds competitive differentiators: budgets, trends, net worth, forecasting, ML categorization. These are enhancement phases driven by user feedback after V1 launch.

**Possible features:** Budget setting and tracking, trend charts (3/6/12 months), net worth tracking, forecasting, smart categorization (ML), intelligent insights, subscription detection.

**Research flag:** ML categorization and forecasting need deeper research. Consider `/gsd:research-phase` for those specific features.

### Phase Ordering Rationale

- **Foundation first:** Banking abstraction, money handling, and transaction immutability are architectural patterns that cannot be retrofitted. Getting these wrong causes rewrites.
- **Import before categorization:** Can't categorize transactions that don't exist. Deduplication strategy must be correct from the start.
- **Categorization before reporting:** Spending breakdowns require categorized transactions. Rule engine provides immediate value, ML deferred to v2.
- **Reporting last in V1:** Charts and trends depend on historical categorized data. This phase demonstrates value of previous phases.
- **Budgets deferred to v2:** Not required to "stop using spreadsheet". Budget tracking needs solid categorization foundation first.

### Research Flags

**Phases likely needing deeper research during planning:**
- **Phase 2 (Transaction Import):** Akahu API specifics need verification — OAuth flow, webhook reliability, rate limits, transaction ID stability, pending → posted behavior. SDK documentation may be sparse. Recommend `/gsd:research-phase` before detailed task planning.
- **Phase 5+ (ML Categorization):** If pursued, needs research on appropriate ML models, training data requirements, confidence scoring, incremental learning. Sparse documentation for budget app ML. Recommend `/gsd:research-phase`.
- **Phase 5+ (Forecasting):** Time-series prediction for budget apps is niche. May need research on appropriate models and libraries. Consider `/gsd:research-phase`.

**Phases with standard patterns (skip research):**
- **Phase 1 (Foundation):** Next.js + Prisma + PostgreSQL setup is extremely well-documented. Banking abstraction is standard adapter pattern. Skip `/gsd:research-phase`.
- **Phase 3 (Categorization):** Rule engines are standard pattern. Text matching (exact/contains/regex) is straightforward. Skip `/gsd:research-phase`.
- **Phase 4 (Reporting):** Recharts documentation is excellent, aggregation queries in Prisma are standard. Skip `/gsd:research-phase`.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Next.js + PostgreSQL + Prisma is proven stack for financial apps. Money handling (decimal.js + dinero.js) is industry standard. Versions should be verified against npm at build time. |
| Features | MEDIUM | Based on competitive analysis of YNAB, Mint (discontinued 2024), PocketSmith, Actual Budget. Table stakes features are clear from user expectations. Differentiators are judgment calls. |
| Architecture | MEDIUM | Banking abstraction, immutable transactions, rule engines are standard patterns for financial apps. Specific Akahu API behavior needs verification. Component boundaries are sound. |
| Pitfalls | MEDIUM | Float arithmetic, duplicate detection, vendor lock-in are well-documented failure modes. Akahu-specific pitfalls (token refresh, ID stability) need live verification. |

**Overall confidence:** MEDIUM

The stack and architectural patterns are HIGH confidence (proven, well-documented, multiple reference implementations). Features and pitfalls are MEDIUM confidence because they're based on domain knowledge and competitive analysis, not live-verified with Akahu API or user research. All research is training-data-based, not live-verified. This is appropriate for initial roadmap creation but specific implementations (especially Akahu integration) should verify assumptions during execution.

### Gaps to Address

- **Akahu API specifics:** Research identified abstractions and general patterns, but specific OAuth flow, webhook reliability, transaction ID stability, rate limits, and pending → posted behavior need verification during Phase 2 planning. Recommend `/gsd:research-phase` before Phase 2 detailed task breakdown.

- **Multi-currency support:** Research assumes NZD-only for v1. If support for multiple currencies is required, decimal.js and dinero.js can handle it, but exchange rates, conversion logic, and multi-currency reporting need architectural consideration. Clarify requirements during Phase 1 planning.

- **Transfer detection heuristics:** Research identifies transfer detection as important (prevent double-counting), but specific matching algorithm (amount + date within N days across accounts) needs design during Phase 2 or 3. Simple v1 could be manual "mark as transfer" flag.

- **Budget period types:** Research warns against monthly-only budgets (fortnightly pay cycles common in NZ), but specific period types (weekly, fortnightly, custom) need requirements validation before Phase 5 budgeting work.

- **ML model selection:** If smart categorization pursued in v2, need to research appropriate model (probably simple Naive Bayes or logistic regression on transaction text features), training data size requirements, and incremental learning approach. Not blocking for v1.

## Sources

### Research Basis
All research is based on training data knowledge (as of January 2025) synthesized from:
- Domain expertise in personal finance application development
- Current JavaScript/TypeScript ecosystem knowledge (Next.js 15, Prisma 6, React 19)
- Banking API integration patterns (Plaid, Yodlee, Akahu architectural similarities)
- Competitive analysis patterns from YNAB, Mint, PocketSmith, Actual Budget
- Financial application best practices (ACID compliance, decimal arithmetic, immutable transactions)

### Confidence Notes
- **HIGH confidence:** Money handling (decimal.js), Next.js patterns, PostgreSQL for financial data
- **MEDIUM confidence:** Feature priorities, Akahu-specific behavior (needs live verification)
- **LOW confidence:** NZ market specifics beyond Akahu integration

### Verification Needed During Execution
- Akahu SDK version and API documentation (Phase 2 planning)
- npm package versions at build time (all phases)
- NZ-specific merchant names for category seed data (Phase 3)
- User feedback on feature priorities after V1 launch (Phase 5 planning)

---
*Research completed: 2026-02-17*
*Ready for roadmap: yes*
