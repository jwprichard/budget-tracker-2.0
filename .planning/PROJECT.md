# Budjet

## What This Is

A personal financial confidence engine that automatically imports bank transactions via Akahu (NZ banking API), detects recurring patterns and income cadence, calculates cashflow protection windows, and provides stability-aware spending insights. Built for a single user with Docker Compose local deployment. Evolving from manual spreadsheet replacement toward automated financial awareness.

## Core Value

Transactions flow in automatically, get intelligently categorized, and the system understands your financial rhythm well enough to tell you what's safe to spend.

## Current Milestone: v2.0 Foundational Intelligence Engines

**Goal:** Build the 4 backend engines that transform Budjet from a transaction tracker into a financial confidence system.

**Target features:**
- Recurring & Income Pattern Detection Engine (auto-detect bills, subscriptions, income cadence)
- Cashflow Window & Protection Engine (dynamic "today → next payday" protection calculation)
- Auto-Categorisation Engine (system-defined categories with essential/discretionary tagging)
- Stability State Engine (translate financial math into emotional state indicator)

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

- [ ] Recurring & income pattern detection (auto-detect from transaction history)
- [ ] Cashflow window & protection calculation (today → next payday)
- [ ] System-defined category model with essential/discretionary tagging
- [ ] Stability state engine with minimal UI indicator

### Out of Scope

- Safe-to-Spend hero metric — v2.1, depends on v2.0 engines
- Essentials Protected indicators — v2.1, depends on v2.0 engines
- Safe Zone Builder — v2.1+
- What-If simulator — v2.1+
- Intelligent nudges / coaching — v2.1+
- Confidence score — v2.1+
- Trend charts and spending over time visualization — future
- Net worth tracking across accounts over time — future
- ML/AI categorization — future, system categories + rules sufficient
- Budget limits per category — future
- Multi-user support — architecture supports it, but single-user for now
- Mobile app — web-first, responsive design works well
- Cloud deployment — local first, then self-hosted

## Context

Shipped v1.0 MVP with 7,062 LOC TypeScript across 181 files.
Tech stack: Next.js 15, PostgreSQL 16, Prisma ORM, Tailwind CSS v3, Recharts, nuqs, TanStack Virtual, dnd-kit.
Akahu banking integration with auto-sync, transfer detection, and deduplication.
Mercury-inspired design system with dark/light mode.

v2.0 design philosophy: Automation over configuration. Protection over precision. Clarity over completeness. Emotional confidence over financial modelling.

Known tech debt:
- Akahu pagination not implemented for large initial syncs (may be incomplete for accounts with very long history)
- Category model rethink needed: moving from user-created flat categories to system-defined categories with essential/discretionary tagging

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
| Flat category list (no hierarchy) | Simpler UX, hierarchy not needed for v1 | ⚠️ Revisit — v2.0 moves to system-defined categories with essential/discretionary tagging |
| TanStack Virtual for transaction list | Handles thousands of rows efficiently | ⚠️ Revisit — complex, required 5 gap-closure plans |
| Recharts for charts | Familiar, good enough for v1 | ⚠️ Revisit — PieChart Label bug required workaround |
| nuqs for URL state | Type-safe URL params with throttle | ✓ Good — clean filter persistence |

| System-defined categories for v2.0 | User-created categories replaced with system categories + essential/discretionary tagging | — Pending |
| Auto-only pattern detection | No manual user input for recurring detection — fully automatic | — Pending |
| Engines-first architecture | Build 4 backend engines before user-facing features (Safe-to-Spend etc.) | — Pending |

---
*Last updated: 2026-02-23 after v2.0 milestone start*
