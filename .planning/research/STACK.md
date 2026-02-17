# Stack Research: Personal Budget Tracker

**Domain:** Personal finance / budget tracking
**Researched:** 2026-02-17
**Confidence:** MEDIUM (training data, not live-verified)

## Recommended Stack

### Core Framework: Next.js + TypeScript
**Confidence:** HIGH

| Component | Choice | Version | Rationale |
|-----------|--------|---------|-----------|
| Framework | Next.js | 15.x | Full-stack React framework — API routes + frontend in one deployable unit. App Router for modern patterns. Perfect for local → self-hosted → cloud path |
| Language | TypeScript | 5.x | Type safety critical for financial data. Catches money math errors at compile time |
| Runtime | Node.js | 22 LTS | Long-term support, native fetch, performance improvements |

**Why Next.js over alternatives:**
- vs SvelteKit: Larger ecosystem, more hiring pool for future multi-user
- vs Remix: Next.js has better deployment flexibility (local Docker, Vercel, self-hosted)
- vs separate frontend/backend: Single codebase simpler for solo dev, can split later

### Database: PostgreSQL + Prisma
**Confidence:** HIGH

| Component | Choice | Version | Rationale |
|-----------|--------|---------|-----------|
| Database | PostgreSQL | 16.x | ACID compliance essential for financial data. JSON support for flexible metadata. Excellent for time-series queries (spending trends) |
| ORM | Prisma | 6.x | Type-safe queries, excellent migration system, schema-first approach. Generated types match your domain models |

**Why PostgreSQL over alternatives:**
- vs SQLite: SQLite works for single-user local, but won't scale to multi-user. Start with Postgres to avoid migration pain
- vs MySQL: PostgreSQL has better JSON support, better for complex financial queries
- vs MongoDB: Financial data is inherently relational (accounts → transactions → categories). Document DB is wrong fit

**Why Prisma over alternatives:**
- vs Drizzle: Prisma has more mature migration story, better for evolving financial schemas
- vs raw SQL: Too error-prone for financial calculations, no type safety
- vs TypeORM: Less active development, Prisma has better DX

### UI Layer
**Confidence:** HIGH

| Component | Choice | Rationale |
|-----------|--------|-----------|
| UI Components | shadcn/ui | Copy-paste components, full control, Tailwind-based. Not a dependency — you own the code |
| Styling | Tailwind CSS 4.x | Utility-first, fast iteration, consistent design |
| Charts | Recharts | React-native charting, good for financial dashboards. Lighter than D3 for this use case |
| State Management | Zustand | Lightweight, no boilerplate. Perfect for client-side state (selected account, filters) |
| Data Fetching | TanStack Query | Cache management, optimistic updates, background refetch. Essential for transaction lists |
| Forms | React Hook Form + Zod | Type-safe validation, good perf. Zod schemas shared between client and server |

### Money Handling
**Confidence:** HIGH — CRITICAL DECISION

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Money math | decimal.js | **NEVER use JavaScript floats for money.** decimal.js provides arbitrary-precision decimals. Store as integers (cents) in DB, use decimal.js for calculations |
| Currency | dinero.js v2 | Money objects with currency awareness. Handles formatting, conversion, arithmetic safely |

**Why this matters:** `0.1 + 0.2 !== 0.3` in JavaScript. One rounding error in a budget tracker destroys user trust permanently.

### Banking Integration
**Confidence:** MEDIUM (Akahu SDK needs version verification)

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Akahu SDK | akahu-sdk | Official TypeScript SDK. Handles OAuth, token refresh, API calls |
| Abstraction | Custom adapter pattern | `IBankingProvider` interface with `AkahuAdapter` implementation. All domain logic uses internal models, never Akahu DTOs directly |

### Authentication
**Confidence:** HIGH

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Auth | NextAuth.js v5 (Auth.js) | Simple credential auth for single user now. OAuth providers ready for multi-user later. Session management built in |

For v1 single-user: simple email/password or even just a local password. Auth.js makes upgrading to OAuth trivial later.

### DevOps / Deployment
**Confidence:** HIGH

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Container | Docker + Docker Compose | Local dev parity with self-hosted. Postgres + app in one `docker compose up` |
| Migrations | Prisma Migrate | Schema versioning, forward-only migrations, team-friendly |
| Environment | dotenv / .env files | Simple secret management for local. Upgrade to proper secret manager for cloud later |

## What NOT to Use

| Technology | Why Not |
|------------|---------|
| MongoDB | Financial data is relational. Transactions belong to accounts, categories have hierarchy |
| GraphQL | Overkill for single-user app. REST/server actions simpler. Can add later if needed |
| Redis | No caching layer needed for single user. Postgres handles everything |
| Microservices | Monolith is correct for this scale. Split when you have a reason, not before |
| Electron/Tauri | Web app is sufficient. Accessible from any device on local network |
| tRPC | Adds complexity without enough benefit over Next.js server actions for this project |
| Float/Number for money | Will cause rounding errors. Use decimal.js + integer cents storage |

## Package Summary

```json
{
  "dependencies": {
    "next": "^15",
    "react": "^19",
    "typescript": "^5",
    "@prisma/client": "^6",
    "@tanstack/react-query": "^5",
    "zustand": "^5",
    "decimal.js": "^10",
    "dinero.js": "^2",
    "akahu": "latest",
    "next-auth": "^5",
    "zod": "^3",
    "react-hook-form": "^7",
    "recharts": "^2",
    "tailwindcss": "^4",
    "date-fns": "^4"
  },
  "devDependencies": {
    "prisma": "^6",
    "vitest": "^3",
    "@testing-library/react": "^16"
  }
}
```

---

## Sources

Based on domain expertise in financial application development and current JavaScript ecosystem knowledge. Version numbers should be verified against npm at build time.
