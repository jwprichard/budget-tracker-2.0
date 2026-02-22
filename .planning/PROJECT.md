# Budget Tracker

## What This Is

A personal budget tracking app that automatically imports bank transactions via Akahu (NZ banking API), categorizes them with priority-ordered rules, and provides monthly spending reports with category breakdowns. Built for a single user with Docker Compose local deployment. Replaces manual spreadsheet tracking with automated data flow and clear spending visibility.

## Core Value

Transactions flow in automatically from all bank accounts and get categorized without manual data entry.

## Requirements

### Validated

- ✓ Automatic transaction import from 8+ bank accounts via Akahu — v1.0
- ✓ Rules-based transaction categorization (e.g. "Countdown" = Groceries) — v1.0
- ✓ Manual category assignment as fallback — v1.0
- ✓ Multi-account view across all connected accounts — v1.0
- ✓ Banking API abstraction layer (Akahu first, extensible to others) — v1.0
- ✓ Account balances display — v1.0
- ✓ Transaction list with search/filter — v1.0
- ✓ Monthly spending breakdown by category — v1.0
- ✓ Month-over-month spending comparison — v1.0

### Active

(None — next milestone requirements to be defined via `/gsd:new-milestone`)

### Out of Scope

- Trend charts and spending over time visualization — v2 candidate
- Net worth tracking across accounts over time — v2 candidate
- Auto-categorization via ML/AI — v2, start with rules-based
- Smart category suggestions — v2, after rules-based is solid
- Budget limits per category — v2 candidate
- Multi-user support — architecture supports it, but v1 is single-user
- Mobile app — web-first, responsive design works well
- Cloud deployment — local first, then self-hosted

## Context

Shipped v1.0 MVP with 7,062 LOC TypeScript across 181 files.
Tech stack: Next.js 15, PostgreSQL 16, Prisma ORM, Tailwind CSS v3, Recharts, nuqs, TanStack Virtual, dnd-kit.
Akahu banking integration with auto-sync, transfer detection, and deduplication.
Mercury-inspired design system with dark/light mode.

Known tech debt:
- Akahu pagination not implemented for large initial syncs (may be incomplete for accounts with very long history)

## Constraints

- **Banking API**: Akahu is NZ-only — API abstraction in place for future international support
- **Single user first**: NextAuth v5 with auto-login scaffolding, extensible to multi-user
- **Local-first**: Runs via Docker Compose, no cloud infrastructure required

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Rules-based categorization first | Simplest to implement, user defines exact rules | ✓ Good — covers NZ merchant patterns well |
| Akahu as first banking integration | User is in NZ, already has API keys | ✓ Good — 8+ accounts connected |
| Local deployment for v1 | Simplest path to usable product | ✓ Good — single Docker Compose command |
| Banking API abstraction layer | Future-proofs for multiple banking APIs | ✓ Good — IBankingProvider interface clean |
| Next.js 15 + PostgreSQL 16 | Modern React with reliable database | ✓ Good — stable foundation |
| Tailwind CSS v3 (not v4) | v3 has stable config format, v4 too new | ✓ Good — no issues |
| Integer cents (BigInt) for money | Prevents float arithmetic errors | ✓ Good — zero rounding bugs |
| TransactionOverlay for immutability | Preserves bank data, user edits separate | ✓ Good — clean separation |
| Flat category list (no hierarchy) | Simpler UX, hierarchy not needed for v1 | ✓ Good — sufficient for NZ spending |
| TanStack Virtual for transaction list | Handles thousands of rows efficiently | ⚠️ Revisit — complex, required 5 gap-closure plans |
| Recharts for charts | Familiar, good enough for v1 | ⚠️ Revisit — PieChart Label bug required workaround |
| nuqs for URL state | Type-safe URL params with throttle | ✓ Good — clean filter persistence |

---
*Last updated: 2026-02-22 after v1.0 milestone*
