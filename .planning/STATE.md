# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-17)

**Core value:** Transactions flow in automatically from all bank accounts and get categorized without manual data entry.
**Current focus:** Phase 3: Transaction Management

## Current Position

Phase: 3 of 5 (Transaction Management)
Plan: 2 of 3 in current phase
Status: In progress
Last activity: 2026-02-18 — Completed 03-02-PLAN.md (Transaction list UI with virtualized scrolling and inline detail)

Progress: [████████░░] 67% (Phase 3 in progress - 2 of 3 plans complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 10
- Average duration: 79 min (1.3 hours)
- Total execution time: 13.4 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 3 | 469 min | 156 min |
| 02-banking-integration | 2 | 309 min | 155 min |
| 02.1-ui-ux-polish | 3 | 22 min | 7 min |
| 03-transaction-management | 2 | 7 min | 4 min |

**Recent Trend:**
- Last 5 plans: 02.1-02 (2 min), 02.1-03 (17 min), 03-01 (4 min), 03-02 (3 min)
- Trend: Rapid UI development with mature patterns and reusable components

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Rules-based categorization first (simplest to implement)
- Akahu as first banking integration (user has API keys)
- Local deployment for v1 (simplest path to usable product)
- Banking API abstraction layer (future-proofs for multiple banking APIs)
- Used akahu@2.4.0 instead of planned @6 (latest available version) — 01-01
- Multi-stage Dockerfile with separate dev, builder, and runner stages — 01-01
- Zod for environment variable validation at module load time — 01-01
- PostgreSQL healthcheck ensures app waits for database readiness — 01-01
- Transaction.amountCents as BigInt for integer cents storage (prevents float errors) — 01-02
- TransactionOverlay as separate table preserves transaction immutability — 01-02
- Money arithmetic uses decimal.js and dinero.js (no JavaScript float operators) — 01-02
- Seed script uses realistic NZ merchants and categories from CONTEXT.md — 01-02
- Banking provider abstraction layer isolates Akahu SDK behind IBankingProvider interface — 01-03
- NextAuth v5 Credentials provider for v1 auto-login scaffolding (future multi-user) — 01-03
- BigInt for money amounts in internal banking types (integer cents precision) — 01-03
- Raw API responses preserved in rawData fields for debugging — 01-03
- Async generator pattern for SSE streaming (yields progress events incrementally) — 02-01
- Per-account error handling: failed accounts don't block others (partial failures) — 02-01
- Initial sync fetches all available history using 2000-01-01 as start date — 02-01
- Module-level mutex prevents concurrent syncs (single sync at a time) — 02-01
- Exponential backoff for transient API failures (3 retries, 1s-4s delays) — 02-01
- TypeScript target ES2020 required for BigInt literal support — 02-01
- Accounts sorted by bank institution, then alphabetically by name within each bank — 02-02
- Relative sync time updates every 60 seconds via useEffect timer — 02-02
- Single global Sync Now button (not per-account) — 02-02
- Empty state shows Sync Now button for first-time sync — 02-02
- Alpine Linux requires musl binary target for Prisma — 02-02
- Prisma DB push runs automatically on dev container startup — 02-02
- Tailwind CSS v3 instead of v4 (v3 provides stable config format required by plan) — 02.1-01
- Teal (173 80% 40%) and emerald (160 84% 39%) as primary/secondary colors per user decision — 02.1-01
- Light mode as default theme on first load (manual toggle, no system detection) — 02.1-01
- disableTransitionOnChange prevents flash artifacts during theme switch — 02.1-01
- Navigation locked to 4 page-level links: Dashboard, Transactions, Categories, Reports — 02.1-02
- Desktop sidebar width: 64 (expanded) / 20 (collapsed) with smooth transition — 02.1-02
- Mobile bottom tabs: clean 4-item layout, theme toggle placed elsewhere — 02.1-02
- Sidebar collapse state managed locally in authenticated layout — 02.1-02
- Active navigation highlights via pathname.startsWith() for consistent highlighting — 02.1-02
- Hero balance section uses bg-gradient-to-br from-primary to-secondary for teal-emerald gradient — 02.1-03
- Account cards use xl:grid-cols-3 breakpoint (1 mobile, 2 tablet, 3 desktop) — 02.1-03
- financial-number class applied to all balance amounts for tabular number alignment — 02.1-03
- Skeleton component follows shadcn/ui pattern with cn() for class composition — 02.1-03
- Sync button uses bg-primary (teal) not blue, matching Mercury aesthetic — 02.1-03
- Dashboard page header simplified to 'Dashboard' title, removing old app-level header — 02.1-03
- Dark mode hero gradient darkened to 35%/30% lightness (from 50%/45%) for richer appearance — 02.1-03
- Cursor-based pagination with compound orderBy (date DESC, id DESC) for stable pagination — 03-01
- Transfer confidence scoring: opposite amounts (40) + cross-account (30) + date proximity (10-35) — 03-01
- Auto-approve threshold 80%, review threshold 50% for transfer detection — 03-01
- Pre-fetch existing externalIds for accurate duplicate tracking during sync — 03-01
- Transfer detection runs automatically after each sync completes — 03-01
- Virtualized list with estimated row sizes (48px headers, 96px rows, 360px expanded) — 03-02
- Mercury-style relaxed card rows instead of dense table rows — 03-02
- Always-editable notes field with 500ms debounce autosave plus on-blur save — 03-02
- Color-coded amounts (emerald for income, red for expense, neutral for transfers) — 03-02
- Inline expansion within virtualized list (dynamic row height) — 03-02

### Pending Todos

None yet.

### Verification Notes

- TransactionOverlay: keep isHidden + isTransfer flags (user approved)
- Dedup: use externalId + accountId (user approved, more reliable than composite key)

### Roadmap Evolution

- Phase 2.1 inserted after Phase 2: UI/UX Polish (URGENT)

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-02-18
Stopped at: Completed 03-02-PLAN.md (Transaction list UI - Phase 3 in progress)
Resume file: .planning/phases/03-transaction-management/03-02-SUMMARY.md

**Phase 3 progress:** 2 of 3 plans complete. Transaction backend complete, transaction list UI with virtualization, date grouping, inline detail expansion, and autosaving notes.
