# Budget Tracker

## What This Is

A personal budget tracking app that automatically imports bank transactions via Akahu (NZ banking API) and categorizes them. Built for a single user initially but architected to support multiple users later. Replaces manual spreadsheet tracking by automating data entry and providing clear visibility into spending.

## Core Value

Transactions flow in automatically from all bank accounts and get categorized without manual data entry.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Automatic transaction import from 8+ bank accounts via Akahu
- [ ] Rules-based transaction categorization (e.g. "Countdown" = Groceries)
- [ ] Manual category assignment as fallback
- [ ] Multi-account view across all connected accounts
- [ ] Banking API abstraction layer (Akahu first, extensible to others)
- [ ] Account balances display
- [ ] Transaction list with search/filter

### Out of Scope

- Monthly spending dashboards — v2 feature, after core import/categorization works
- Trend charts and spending over time visualization — v2
- Net worth tracking across accounts over time — v2
- Auto-categorization via ML/AI — v2, start with rules-based
- Smart category suggestions — v2, after rules-based is solid
- Budget limits per category — v2
- Multi-user support — architecture supports it, but v1 is single-user
- Mobile app — web-first
- Cloud deployment — local first, then self-hosted

## Context

- User currently tracks budget manually in spreadsheets — main pain points are manual data entry and difficulty seeing the big picture
- Akahu API keys already obtained and ready to use
- 8+ bank accounts across multiple NZ institutions need connecting
- Categorization strategy: start with rules-based (simplest), later add suggestions, then auto-categorization
- Deployment path: local → self-hosted → eventually cloud
- No tech stack preference — research should determine best fit

## Constraints

- **Banking API**: Akahu is NZ-only — API abstraction needed for future international support
- **Single user first**: Auth can be simple initially but must be extensible
- **Local-first**: Must run without cloud infrastructure for v1

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Rules-based categorization first | Simplest to implement, user defines exact rules | — Pending |
| Akahu as first banking integration | User is in NZ, already has API keys | — Pending |
| Local deployment for v1 | Simplest path to usable product | — Pending |
| Banking API abstraction layer | Future-proofs for multiple banking APIs | — Pending |

---
*Last updated: 2026-02-17 after initialization*
