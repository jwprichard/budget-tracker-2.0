# Phase 1: Foundation - Context

**Gathered:** 2026-02-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Establish core architecture patterns that prevent rewrites: Docker setup with PostgreSQL, Next.js project scaffolding, banking provider abstraction layer (IBankingProvider interface with AkahuAdapter), money handling with integer cents and decimal.js, immutable transaction records with user overlay, and stubbed single-user auth. This phase delivers a running app skeleton with correct data patterns — no UI features yet.

</domain>

<decisions>
## Implementation Decisions

### Authentication
- No login required for v1 — app is on local network only
- Stub out user infrastructure: single default user row in DB, session middleware auto-logs in
- Auth code exists as scaffolding for future multi-user upgrade, but no login form or password needed now

### Project Structure
- Standard Next.js app directory structure (app/, not pages/)
- Claude's discretion on where domain logic lives (lib/ vs src/ — pick what fits Next.js conventions best)
- API routes in app/api/ following Next.js conventions

### Docker Setup
- Full Docker workflow — everything in Docker (app + PostgreSQL)
- Single `docker compose up` starts the entire stack
- Hot reload must work inside Docker for development
- Seed data included: sample NZ transactions and default categories pre-populated on first run
- Akahu credentials via .env file (AKAHU_APP_TOKEN, AKAHU_USER_TOKEN) — no config UI

### Data Model
- Transaction overlay supports: notes and category override only (no merchant name customization in v1)
- Every amount includes currency code (NZD default) — prepared for multi-currency future
- Default expense categories: Groceries, Transport, Dining, Utilities, Rent/Mortgage, Insurance, Subscriptions, Entertainment, Health, Shopping, Education, Gifts
- Default income categories: Salary, Interest, Refunds, Other Income
- Categories stored as database data, not code enums — user-customizable

### Claude's Discretion
- Domain logic folder structure (lib/ vs src/ — whatever fits Next.js best)
- Exact Prisma schema field names and types
- Docker configuration details (volumes, networking)
- Seed data content (realistic NZ merchant names, amounts)
- Loading skeleton and error state patterns

</decisions>

<specifics>
## Specific Ideas

- Akahu uses single-app mode (app token + user token), NOT OAuth — OAuth is for paid multi-user plans
- Integer cents for all money storage, decimal.js for arithmetic, dinero.js for money objects
- Raw Akahu API responses preserved in JSON field for debugging
- Composite dedup key for transactions: date + amount + merchant + account

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-02-17*
