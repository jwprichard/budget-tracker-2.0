# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-17)

**Core value:** Transactions flow in automatically from all bank accounts and get categorized without manual data entry.
**Current focus:** Phase 2: Banking Integration

## Current Position

Phase: 2 of 5 (Banking Integration)
Plan: 2 of 2 in current phase
Status: Phase complete — ready for verification
Last activity: 2026-02-18 — Completed 02-02-PLAN.md (Dashboard UI with sync controls)

Progress: [████░░░░░░] 100%

## Performance Metrics

**Velocity:**
- Total plans completed: 5
- Average duration: 154 min (2.6 hours)
- Total execution time: 12.8 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 3 | 469 min | 156 min |
| 02-banking-integration | 2 | 309 min | 155 min |

**Recent Trend:**
- Last 5 plans: 01-02 (4 min), 01-03 (7 min), 02-01 (5 min), 02-02 (304 min)
- Trend: Mixed - quick API routes, longer UI implementation with checkpoint verification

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
Stopped at: Completed 02-02-PLAN.md (Dashboard UI with sync controls)
Resume file: .planning/phases/02-banking-integration/02-02-SUMMARY.md
