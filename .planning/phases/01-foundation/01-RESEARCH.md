# Phase 1: Foundation - Research

**Researched:** 2026-02-17
**Domain:** Full-stack TypeScript application foundation (Next.js + PostgreSQL + Docker)
**Confidence:** HIGH

## Summary

Phase 1 establishes the architectural patterns that prevent the three most common rewrite triggers in financial applications: tight coupling to external APIs, float arithmetic errors in money calculations, and mutable transaction records. The foundation uses industry-standard tools (Next.js 15, Prisma 6, PostgreSQL 16, Docker) with proven patterns (banking provider abstraction, integer cents storage, immutable records with overlay).

Next.js 15 with App Router provides a unified full-stack framework, Prisma offers type-safe database access with excellent migration tooling, and Docker Compose enables single-command local development with hot reload. The banking provider abstraction layer (IBankingProvider interface + AkahuAdapter) ensures Akahu-specific logic never leaks into domain code.

**Primary recommendation:** Use multi-stage Dockerfiles with development target for hot reload, store all money as integer cents with decimal.js for arithmetic, implement banking abstraction from day one, and structure transactions as immutable records with a separate overlay table for user modifications.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Authentication:**
- No login required for v1 — app is on local network only
- Stub out user infrastructure: single default user row in DB, session middleware auto-logs in
- Auth code exists as scaffolding for future multi-user upgrade, but no login form or password needed now

**Project Structure:**
- Standard Next.js app directory structure (app/, not pages/)
- Claude's discretion on where domain logic lives (lib/ vs src/ — pick what fits Next.js conventions best)
- API routes in app/api/ following Next.js conventions

**Docker Setup:**
- Full Docker workflow — everything in Docker (app + PostgreSQL)
- Single `docker compose up` starts the entire stack
- Hot reload must work inside Docker for development
- Seed data included: sample NZ transactions and default categories pre-populated on first run
- Akahu credentials via .env file (AKAHU_APP_TOKEN, AKAHU_USER_TOKEN) — no config UI

**Data Model:**
- Transaction overlay supports: notes and category override only (no merchant name customization in v1)
- Every amount includes currency code (NZD default) — prepared for multi-currency future
- Default expense categories: Groceries, Transport, Dining, Utilities, Rent/Mortgage, Insurance, Subscriptions, Entertainment, Health, Shopping, Education, Gifts
- Default income categories: Salary, Interest, Refunds, Other Income
- Categories stored as database data, not code enums — user-customizable

**Specific Implementation Details:**
- Akahu uses single-app mode (app token + user token), NOT OAuth
- Integer cents for all money storage, decimal.js for arithmetic, dinero.js for money objects
- Raw Akahu API responses preserved in JSON field for debugging
- Composite dedup key for transactions: date + amount + merchant + account

### Claude's Discretion
- Domain logic folder structure (lib/ vs src/ — whatever fits Next.js best)
- Exact Prisma schema field names and types
- Docker configuration details (volumes, networking)
- Seed data content (realistic NZ merchant names, amounts)
- Loading skeleton and error state patterns

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FNDN-01 | App runs locally via Docker Compose (one command to start) | Docker Compose setup with multi-stage Dockerfile, healthchecks, depends_on service_healthy pattern |
| FNDN-02 | All money stored as integer cents with decimal.js arithmetic | PostgreSQL BigInt type, decimal.js for calculations, dinero.js for money objects with currency awareness |
| FNDN-03 | Banking API abstraction layer (Akahu adapter, extensible interface) | Adapter pattern with IBankingProvider interface, AkahuAdapter implementation, Akahu SDK integration |
| FNDN-04 | Single-user authentication (simple login, extensible to multi-user) | NextAuth v5 with stubbed credentials provider, auto-login middleware, User table schema |
| FNDN-05 | Transactions stored as immutable records with user overlay for modifications | Separate Transaction and TransactionOverlay tables, JSON field for raw API data, soft deletes only |

</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 15.x | Full-stack React framework with App Router | Industry standard for TypeScript full-stack apps, unified codebase, excellent Docker support, built-in API routes |
| TypeScript | 5.x | Type-safe JavaScript | Compile-time safety critical for financial calculations, catches money math errors before runtime |
| Node.js | 22 LTS | JavaScript runtime | Long-term support (until 2027), native fetch API, performance improvements, stable for production |
| PostgreSQL | 16.x | Relational database | ACID compliance essential for financial data, excellent JSON support, superior to MySQL for complex queries |
| Prisma | 6.x | Type-safe ORM | Auto-generated types match schema exactly, best-in-class migrations, schema-first approach prevents type mismatches |
| Docker + Docker Compose | Latest | Containerization and orchestration | Development/production parity, single command to start entire stack, cross-platform consistency |

**Installation:**
```bash
npm install next@15 react@19 react-dom@19 typescript@5
npm install @prisma/client@6
npm install -D prisma@6
```

### Money Handling (CRITICAL)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| decimal.js | 10.x | Arbitrary-precision arithmetic | JavaScript floats cause rounding errors (0.1 + 0.2 ≠ 0.3). Decimal.js prevents phantom cents in budget totals |
| dinero.js | 2.0.0-alpha.14 | Money objects with currency | Type-safe money with currency code, immutable operations, formatting. Martin Fowler money pattern |

**CRITICAL:** Never use JavaScript `Number` type for money. One rounding error destroys user trust permanently.

**Installation:**
```bash
npm install decimal.js dinero.js
```

### Banking Integration

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| akahu | 6.x (latest) | Official Akahu SDK for TypeScript | Complete TypeScript bindings, handles authentication, pagination, provides typed responses |

**Installation:**
```bash
npm install akahu
```

### Authentication

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| NextAuth.js (Auth.js) | 5.x | Authentication for Next.js | Simplified v5 API (single auth() function), supports credentials for v1 + OAuth ready for v2, session management built-in |

**Installation:**
```bash
npm install next-auth@beta
```

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| zod | 3.x | TypeScript-first schema validation | API input validation, shared types between client/server, Prisma schema validation |
| date-fns | 4.x | Date manipulation | Timezone-aware date handling (NZ timezone for budgets), safer than native Date for financial apps |
| @faker-js/faker | 9.x | Fake data generation | Generate realistic NZ transaction data for seed script (merchants, amounts, dates) |

**Installation:**
```bash
npm install zod date-fns
npm install -D @faker-js/faker
```

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Next.js | Remix / SvelteKit | Remix excellent but Next.js has more mature Docker ecosystem. SvelteKit smaller but less hiring pool |
| Prisma | Drizzle ORM | Drizzle faster but Prisma has superior migration story for evolving financial schemas |
| PostgreSQL | SQLite | SQLite fine for single-user but forces painful migration for multi-user v2. Start with Postgres |
| decimal.js | currency.js | currency.js lighter but decimal.js handles larger numbers (bigint support) for enterprise readiness |
| dinero.js v2 | dinero.js v1 | v2 in alpha but tree-shakeable, better TypeScript. v1 stable but larger bundle. Use v2 for modern build |

## Architecture Patterns

### Recommended Project Structure

Based on Next.js 15 conventions and [community best practices](https://medium.com/@burpdeepak96/the-battle-tested-nextjs-project-structure-i-use-in-2025-f84c4eb5f426):

```
/
├── app/                      # Next.js App Router (routes + UI)
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Home page
│   └── api/                 # API routes
│       ├── auth/            # Auth endpoints
│       └── sync/            # Transaction sync endpoint
├── src/                      # Application source code
│   ├── lib/                 # Third-party integrations
│   │   ├── auth.ts          # NextAuth config
│   │   ├── db.ts            # Prisma client singleton
│   │   └── akahu/           # Akahu SDK wrapper
│   ├── domain/              # Domain logic (banking abstraction)
│   │   ├── banking/
│   │   │   ├── provider.interface.ts   # IBankingProvider
│   │   │   └── akahu-adapter.ts        # AkahuAdapter
│   │   ├── transactions/
│   │   │   └── dedup.ts     # Deduplication logic
│   │   └── money/
│   │       └── currency.ts  # Money handling utilities
│   └── utils/               # Pure utility functions
│       ├── format.ts        # Formatting helpers
│       └── date.ts          # Date utilities
├── prisma/
│   ├── schema.prisma        # Database schema
│   ├── seed.ts              # Seed data script
│   └── migrations/          # Migration history
├── docker/
│   ├── Dockerfile.dev       # Development multi-stage build
│   ├── Dockerfile.prod      # Production build
│   └── .dockerignore
├── docker-compose.yml       # Local development stack
└── .env.example             # Environment template
```

**Key decisions:**
- **`src/` folder**: Keeps root clean, separates code from config (recommended for larger apps)
- **`lib/` vs `utils/`**: lib/ for third-party integrations (Prisma, Akahu), utils/ for pure functions
- **`domain/`**: Banking abstraction and core business logic isolated from framework
- **API routes in `app/api/`**: Standard Next.js 15 pattern

### Pattern 1: Banking Provider Abstraction Layer

**What:** Interface-based abstraction ensuring no Akahu-specific logic leaks into domain code.

**When to use:** From day one. Retrofitting abstraction is extremely painful.

**Example:**
```typescript
// src/domain/banking/provider.interface.ts
export interface IBankingProvider {
  getAccounts(): Promise<InternalAccount[]>;
  getTransactions(accountId: string, since: Date): Promise<InternalTransaction[]>;
  getBalances(): Promise<AccountBalance[]>;
  refreshConnection(): Promise<void>;
}

// src/domain/banking/akahu-adapter.ts
import { AkahuClient } from 'akahu';

export class AkahuAdapter implements IBankingProvider {
  constructor(private client: AkahuClient) {}

  async getAccounts(): Promise<InternalAccount[]> {
    const akahuAccounts = await this.client.accounts.list();
    return akahuAccounts.items.map(this.toInternalAccount);
  }

  private toInternalAccount(akahu: AkahuAccount): InternalAccount {
    // Transform Akahu DTO to internal model
    return {
      id: generateId(),
      externalId: akahu._id,
      provider: 'akahu',
      name: akahu.name,
      type: akahu.type,
      currency: akahu.formatted_account.currency,
      rawData: akahu, // Preserve original for debugging
    };
  }
}

// Domain services use interface, never Akahu directly
class TransactionService {
  constructor(private bankingProvider: IBankingProvider) {}

  async syncTransactions() {
    const accounts = await this.bankingProvider.getAccounts();
    // Domain logic works with InternalAccount
  }
}
```

**Source:** [Adapter pattern guide](https://medium.com/@robinviktorsson/a-guide-to-the-adapter-design-pattern-in-typescript-and-node-js-with-practical-examples-f11590ace581)

### Pattern 2: Money Storage (Integer Cents)

**What:** Store all monetary amounts as integer cents in database, use decimal.js for calculations.

**When to use:** Every money field in every table. No exceptions.

**Example:**
```typescript
// Prisma schema
model Transaction {
  id          String   @id @default(cuid())
  amountCents BigInt   // Store as integer cents
  currency    String   // Always include currency code
  // ... other fields
}

// Domain logic
import Decimal from 'decimal.js';
import { dinero, add, toDecimal } from 'dinero.js';
import { NZD } from 'dinero.js/currencies';

// Reading from DB
const transaction = await prisma.transaction.findUnique({ where: { id } });
const amount = dinero({ amount: Number(transaction.amountCents), currency: NZD });

// Arithmetic
const total = add(amount1, amount2);

// Display
const formatted = toDecimal(total); // "15.20"

// NEVER do this:
const badTotal = 0.1 + 0.2; // 0.30000000000000004
```

**Sources:**
- [Money handling in JavaScript](https://frontstuff.io/how-to-handle-monetary-values-in-javascript)
- [Prisma money storage discussion](https://github.com/prisma/prisma/discussions/10160)
- [PostgreSQL numeric types](https://www.prisma.io/docs/orm/reference/prisma-schema-reference)

### Pattern 3: Immutable Transactions with Overlay

**What:** Imported transactions never change. User modifications stored in separate overlay table.

**When to use:** All financial records that come from external sources.

**Example:**
```typescript
// Prisma schema
model Transaction {
  id          String   @id @default(cuid())
  externalId  String   // Akahu transaction ID
  accountId   String
  date        DateTime
  amountCents BigInt
  currency    String   @default("NZD")
  merchant    String
  description String
  rawData     Json     // Full Akahu API response
  importedAt  DateTime @default(now())

  overlay     TransactionOverlay?

  @@unique([externalId, accountId]) // Dedup key
  @@index([date, accountId])
}

model TransactionOverlay {
  transactionId String      @id
  transaction   Transaction @relation(fields: [transactionId], references: [id])

  notes         String?
  categoryId    String?     // Manual category override
  isHidden      Boolean     @default(false)
  isTransfer    Boolean     @default(false)

  updatedAt     DateTime    @updatedAt
}

// Query pattern: always join overlay
const transactions = await prisma.transaction.findMany({
  include: { overlay: true },
});

// Display uses overlay.categoryId if present, else rule-based category
const displayCategory = tx.overlay?.categoryId ?? tx.ruleCategoryId;
```

**Why:** Preserves audit trail, enables "reset to original", reconciliation stays possible.

**Source:** [Event sourcing for financial apps](https://softwarepatternslexicon.com/patterns-ts/10/3/)

### Pattern 4: Docker Multi-Stage Build with Hot Reload

**What:** Separate stages for dependencies, development, and production in single Dockerfile.

**When to use:** All Next.js projects using Docker for development.

**Example:**
```dockerfile
# docker/Dockerfile.dev
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:22-alpine AS dev
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=development
EXPOSE 3000
CMD ["npm", "run", "dev"]

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: budget_tracker
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./prisma/seed.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "postgres", "-d", "budget_tracker"]
      interval: 5s
      timeout: 5s
      retries: 5
      start_period: 10s
    ports:
      - "5432:5432"

  app:
    build:
      context: .
      dockerfile: docker/Dockerfile.dev
      target: dev
    volumes:
      - .:/app
      - /app/node_modules
      - /app/.next
    environment:
      DATABASE_URL: postgresql://postgres:postgres@db:5432/budget_tracker
      AKAHU_APP_TOKEN: ${AKAHU_APP_TOKEN}
      AKAHU_USER_TOKEN: ${AKAHU_USER_TOKEN}
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy

volumes:
  postgres_data:
```

**Key details:**
- `target: dev` stops at dev stage for hot reload
- Volume mount `.:/app` syncs host changes to container
- `node_modules` volume prevents host/container conflicts
- `depends_on: service_healthy` waits for PostgreSQL

**Sources:**
- [Next.js Docker multi-stage builds](https://johnnymetz.com/posts/dockerize-nextjs-app/)
- [Docker Compose healthchecks](https://last9.io/blog/docker-compose-health-checks/)
- [Next.js Docker hot reload](https://damianhodgkiss.com/tutorials/containerizing-nextjs-for-local-and-production)

### Pattern 5: Prisma Seed Script for Financial Data

**What:** TypeScript seed script in `prisma/seed.ts` populates default categories and sample transactions.

**When to use:** Development databases, demo environments, integration tests.

**Example:**
```typescript
// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
  // Create default user
  const user = await prisma.user.create({
    data: {
      email: 'user@localhost',
      name: 'Default User',
    },
  });

  // Seed expense categories
  const expenseCategories = [
    'Groceries', 'Transport', 'Dining', 'Utilities', 'Rent/Mortgage',
    'Insurance', 'Subscriptions', 'Entertainment', 'Health',
    'Shopping', 'Education', 'Gifts'
  ];

  for (const name of expenseCategories) {
    await prisma.category.create({
      data: {
        name,
        type: 'expense',
        isDefault: true,
      },
    });
  }

  // Seed income categories
  const incomeCategories = ['Salary', 'Interest', 'Refunds', 'Other Income'];
  for (const name of incomeCategories) {
    await prisma.category.create({
      data: {
        name,
        type: 'income',
        isDefault: true,
      },
    });
  }

  // Create sample NZ transactions
  const nzMerchants = [
    'Countdown', 'New World', 'Pak\'nSave', // Supermarkets
    'BP', 'Z Energy', 'Caltex', // Fuel
    'Spark', 'Vodafone', // Telco
    'Hell Pizza', 'Burger King', // Food
  ];

  for (let i = 0; i < 50; i++) {
    await prisma.transaction.create({
      data: {
        externalId: faker.string.uuid(),
        accountId: 'seed-account',
        date: faker.date.recent({ days: 90 }),
        amountCents: faker.number.int({ min: -25000, max: -500 }), // $5-$250 expenses
        currency: 'NZD',
        merchant: faker.helpers.arrayElement(nzMerchants),
        description: faker.commerce.productDescription(),
        rawData: {},
        importedAt: new Date(),
      },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

**Configuration (package.json):**
```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

**Run:** `npx prisma db seed`

**Sources:**
- [Prisma seeding guide](https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding)
- [Seeding financial data](https://www.pluralsight.com/labs/codeLabs/guided-implementing-prisma-in-a-nextjs-finance-application)

### Anti-Patterns to Avoid

- **Akahu imports in domain services:** Only adapters import Akahu. Services use IBankingProvider interface.
- **Floats for money:** Never use `Number` type for currency amounts. Always integer cents + decimal.js.
- **Mutable transaction records:** Never UPDATE imported transactions. CREATE overlay records instead.
- **Category enums in code:** Categories in database table, not TypeScript enums. Users customize.
- **Secrets in git:** All tokens in .env file. .env in .gitignore always.
- **localhost in Docker:** Services use service names as hostnames (`db:5432`, not `localhost:5432`).
- **Missing healthchecks:** Always use `depends_on: service_healthy` for database dependencies.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Money arithmetic | Custom decimal math | decimal.js + dinero.js | JavaScript floats cause rounding errors. decimal.js handles edge cases (precision, overflow) |
| ORM / query builder | Raw SQL + manual types | Prisma | Type safety, migrations, generated client prevents SQL injection and type mismatches |
| Authentication | Custom JWT + session | NextAuth v5 | Security is hard. Token refresh, CSRF protection, session management are solved problems |
| API client | fetch() wrappers | Akahu SDK | Official SDK has TypeScript types, pagination, rate limiting, error handling built-in |
| Database schema changes | Manual ALTER TABLE | Prisma Migrate | Migration history, forward-only migrations, team coordination. Manual SQL breaks in production |
| Docker orchestration | Shell scripts | Docker Compose | Dependency management, healthchecks, volume management, networking are complex. Compose solves it |
| Date/time math | new Date() | date-fns | Timezone bugs destroy financial reports. date-fns handles NZ timezone, DST, month boundaries |

**Key insight:** Financial applications have zero tolerance for bugs. Use battle-tested libraries for money, time, and data integrity.

## Common Pitfalls

### Pitfall 1: Hardcoding Akahu Logic Throughout Codebase

**What goes wrong:** Akahu-specific code spreads into services, components, database schema. When Akahu API changes or you add another provider, massive rewrite required.

**Why it happens:** "We only use Akahu, why abstract?" Then 6 months later: API changes, or user requests Plaid support.

**How to avoid:**
- Define IBankingProvider interface BEFORE writing any Akahu code
- All domain logic imports interface, never Akahu SDK
- AkahuAdapter is ONLY place that imports Akahu
- Internal models (InternalTransaction, InternalAccount) differ from Akahu DTOs
- Test with mock implementation (no API keys needed)

**Warning signs:**
- `import { AkahuClient }` in files outside `src/domain/banking/akahu-adapter.ts`
- Database fields named `akahu_transaction_id` instead of generic `external_id`
- Can't run tests without Akahu credentials

**Phase mapping:** Foundation — correct from day one, painful to retrofit

### Pitfall 2: JavaScript Float Arithmetic for Money

**What goes wrong:** `0.1 + 0.2 = 0.30000000000000004`. Budget totals don't add up. Users see $123.99999999 instead of $124.00. Trust destroyed.

**Why it happens:** JavaScript Numbers are IEEE 754 floats. Decimal fractions can't be represented exactly in binary.

**How to avoid:**
- Store ALL money as integer cents (BigInt in Prisma)
- Use decimal.js for calculations: `new Decimal(123).add(456)`
- Use dinero.js for money objects: `dinero({ amount: 12399, currency: NZD })`
- Never use `+`, `-`, `*`, `/` operators on money
- Test with edge cases: $0.01, $0.07, $0.09 (problematic in binary)

**Warning signs:**
- `Float`, `Double`, `Decimal` types in Prisma schema
- `amount: number` in TypeScript interfaces
- Math operators (+, -, *, /) used on currency values

**Phase mapping:** Must be correct from first transaction model — impossible to fix later

**Sources:**
- [Why floats fail for money](https://frontstuff.io/how-to-handle-monetary-values-in-javascript)
- [Storing money in Prisma](https://wanago.io/2024/03/04/api-nestjs-money-postgresql-prisma/)

### Pitfall 3: Treating Transactions as Mutable Records

**What goes wrong:** Allow direct editing of imported transactions. Reconciliation breaks. Can't reconstruct what actually happened. Financial audit fails.

**Why it happens:** CRUD mindset: "transaction is wrong, let me UPDATE it." But imported transactions are facts, not editable records.

**How to avoid:**
- Separate Transaction (immutable) and TransactionOverlay (user changes) tables
- Transaction never has UPDATE queries, only INSERT
- Soft deletes only: `isHidden` flag, never DELETE
- Store raw API response in JSON field
- "Reset to original" feature to undo user changes

**Warning signs:**
- `UPDATE transactions SET merchant = ?` queries
- No audit trail of who changed what
- Can't explain why balance differs from bank

**Phase mapping:** Data model must support this from foundation

### Pitfall 4: Missing Docker Hot Reload

**What goes wrong:** Code changes don't appear in running container. Developer restarts container 50 times per day. "Docker is too slow for development."

**Why it happens:** Dockerfile COPY . happens at build time. Volume mounts not configured.

**How to avoid:**
- Multi-stage Dockerfile with `dev` target
- Volume mount project directory: `.:/app`
- Volume for node_modules: `/app/node_modules` (prevents host/container mismatch)
- Volume for .next: `/app/.next` (prevents build cache issues)
- `target: dev` in docker-compose.yml

**Warning signs:**
- Need `docker compose restart` after code change
- "Docker is too slow, I'll run locally instead"

**Phase mapping:** Foundation — sets developer experience for entire project

**Sources:**
- [Next.js Docker hot reload](https://jameschambers.co.uk/nextjs-hot-reload-docker-development/)
- [Docker volume strategies](https://medium.com/@elifront/best-next-js-docker-compose-hot-reload-production-ready-docker-setup-28a9125ba1dc)

### Pitfall 5: Forgetting Service Dependencies in Docker

**What goes wrong:** App container starts before PostgreSQL is ready. App crashes with "connection refused." Intermittent failures on `docker compose up`.

**Why it happens:** `depends_on` only waits for container start, not readiness. PostgreSQL takes 5-10 seconds to accept connections.

**How to avoid:**
- Add healthcheck to database service: `pg_isready` command
- Use `depends_on: db: condition: service_healthy` in app service
- Add `start_period: 10s` to healthcheck for initial startup grace period
- Test with `docker compose down -v && docker compose up` (cold start)

**Warning signs:**
- App logs "ECONNREFUSED" on first startup
- `docker compose up` works second time, not first
- Tests fail intermittently in CI

**Phase mapping:** Foundation — Docker Compose configuration

**Sources:**
- [Docker Compose healthchecks](https://last9.io/blog/docker-compose-health-checks/)
- [Service dependencies](https://docs.docker.com/compose/how-tos/startup-order/)

### Pitfall 6: Not Preserving Raw API Responses

**What goes wrong:** Import transaction, transform to internal model, discard original. API changes field structure. You can't parse old transactions. Or you need debug info not captured.

**Why it happens:** "We extracted what we need, why keep the rest?"

**How to avoid:**
- Add `rawData Json` field to Transaction table
- Store complete Akahu API response
- Adapter transforms to internal model, but preserves original
- Enables debugging: "what did Akahu actually send?"
- Future-proofs: can extract new fields without re-syncing

**Warning signs:**
- "What was the original transaction description?"
- Can't debug why categorization is wrong
- Need to re-import all transactions after schema change

**Phase mapping:** Must be in initial schema

### Pitfall 7: Naive Transaction Deduplication

**What goes wrong:** Same transaction imported multiple times. Balances wrong. Or worse: legitimate duplicate transactions (two $5 coffees same day) incorrectly merged.

**Why it happens:** Akahu transaction IDs change during pending → posted. Or API returns overlapping date ranges.

**How to avoid:**
- Composite unique constraint: `@@unique([date, amountCents, merchant, accountId])`
- Store `externalId` separately for API reference
- Fuzzy matching for pending → posted transition
- "Possible duplicate" warnings rather than silently dropping
- Test with real transaction history (includes duplicates, splits, pending)

**Warning signs:**
- Balance doesn't match bank
- Duplicate transactions after re-sync
- Legitimate duplicates incorrectly merged

**Phase mapping:** Foundation — dedup strategy in initial schema

### Pitfall 8: No Environment Variable Validation

**What goes wrong:** App starts without `AKAHU_APP_TOKEN`. Crashes on first API call with cryptic error. Or worse: uses default value, connects to wrong environment.

**Why it happens:** Env vars are strings or undefined. No type checking.

**How to avoid:**
- Validate env vars at startup with zod schema
- Fail fast with clear error: "Missing AKAHU_APP_TOKEN in .env"
- .env.example with all required variables documented
- Different validation for development vs production

**Example:**
```typescript
// src/lib/env.ts
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  AKAHU_APP_TOKEN: z.string().min(1),
  AKAHU_USER_TOKEN: z.string().min(1),
  NODE_ENV: z.enum(['development', 'production', 'test']),
});

export const env = envSchema.parse(process.env);
```

**Warning signs:**
- Cryptic "undefined is not a function" errors
- App starts successfully but crashes on first API call
- "It works on my machine" (different env vars)

**Phase mapping:** Foundation — environment setup

## Code Examples

Verified patterns from official sources:

### Prisma Client Singleton (Next.js)

```typescript
// src/lib/db.ts
// Prevents multiple Prisma clients in development (hot reload)
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

**Source:** [Prisma best practices](https://www.prisma.io/docs/orm/more/help-and-troubleshooting/help-articles/nextjs-prisma-client-dev-practices)

### NextAuth v5 Minimal Configuration (Auto-Login)

```typescript
// src/lib/auth.ts
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {},
      authorize: async () => {
        // v1: Always return default user (auto-login)
        return {
          id: 'default-user',
          email: 'user@localhost',
          name: 'Default User',
        };
      },
    }),
  ],
});

// app/api/auth/[...nextauth]/route.ts
export { handlers as GET, handlers as POST };

// middleware.ts - Auto-login on every request
import { auth } from '@/lib/auth';

export default auth((req) => {
  if (!req.auth) {
    // Trigger auto-login by redirecting to /api/auth/signin
    return Response.redirect(new URL('/api/auth/signin', req.url));
  }
});
```

**Source:** [NextAuth v5 guide](https://medium.com/front-end-weekly/setting-up-authentication-in-next-js-15-using-nextauth-js-v5-264f54d5471f)

### Akahu SDK Initialization

```typescript
// src/lib/akahu/client.ts
import { AkahuClient } from 'akahu';
import { env } from '@/lib/env';

export const akahuClient = new AkahuClient({
  appToken: env.AKAHU_APP_TOKEN,
  // Personal app mode: user token in environment
  // Future OAuth: user token from session/database
});

// With user token for personal app
export function getAkahuUserClient(userToken: string) {
  return new AkahuClient({
    appToken: env.AKAHU_APP_TOKEN,
    userToken: userToken,
  });
}
```

**Source:** [Akahu SDK documentation](https://github.com/akahu-io/akahu-sdk-js)

### Banking Provider Interface Implementation

```typescript
// src/domain/banking/provider.interface.ts
export interface IBankingProvider {
  getAccounts(): Promise<InternalAccount[]>;
  getTransactions(accountId: string, since: Date): Promise<InternalTransaction[]>;
  refreshConnection(): Promise<void>;
}

export type InternalAccount = {
  id: string;
  externalId: string;
  provider: string;
  name: string;
  type: string;
  currency: string;
  balance?: number;
  lastSyncAt?: Date;
  rawData: unknown;
};

export type InternalTransaction = {
  externalId: string;
  accountId: string;
  date: Date;
  amountCents: bigint;
  currency: string;
  merchant: string;
  description: string;
  type: 'debit' | 'credit';
  status: 'pending' | 'posted';
  rawData: unknown;
};

// src/domain/banking/akahu-adapter.ts
import { AkahuClient } from 'akahu';
import type { IBankingProvider, InternalAccount, InternalTransaction } from './provider.interface';

export class AkahuAdapter implements IBankingProvider {
  constructor(private client: AkahuClient) {}

  async getAccounts(): Promise<InternalAccount[]> {
    const response = await this.client.accounts.list();
    return response.items.map((acc) => ({
      id: `akahu-${acc._id}`,
      externalId: acc._id,
      provider: 'akahu',
      name: acc.name,
      type: acc.type,
      currency: acc.formatted_account?.currency || 'NZD',
      balance: acc.balance?.current,
      lastSyncAt: acc.refreshed ? new Date(acc.refreshed.last) : undefined,
      rawData: acc,
    }));
  }

  async getTransactions(accountId: string, since: Date): Promise<InternalTransaction[]> {
    const response = await this.client.transactions.list(accountId, {
      start: since.toISOString(),
    });

    return response.items.map((tx) => ({
      externalId: tx._id,
      accountId: accountId,
      date: new Date(tx.date),
      amountCents: BigInt(Math.round(tx.amount * 100)),
      currency: tx.currency || 'NZD',
      merchant: tx.merchant?.name || tx.description,
      description: tx.description,
      type: tx.amount < 0 ? 'debit' : 'credit',
      status: tx.type === 'PENDING' ? 'pending' : 'posted',
      rawData: tx,
    }));
  }

  async refreshConnection(): Promise<void> {
    // Trigger Akahu refresh
    await this.client.accounts.refresh();
  }
}
```

### Prisma Schema for Financial Data

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())
}

model Account {
  id             String   @id @default(cuid())
  externalId     String   // Akahu account ID
  provider       String   @default("akahu")
  userId         String   // v1: single user, v2: multiple users
  name           String
  type           String   // checking, savings, credit
  currency       String   @default("NZD")
  balanceCents   BigInt?  // Current balance in cents
  balanceUpdatedAt DateTime?
  lastSyncAt     DateTime?
  syncStatus     String   @default("pending") // pending, syncing, success, error
  rawData        Json     @default("{}")
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  transactions   Transaction[]

  @@unique([externalId, provider])
  @@index([userId])
}

model Transaction {
  id          String   @id @default(cuid())
  externalId  String   // Akahu transaction ID
  accountId   String
  account     Account  @relation(fields: [accountId], references: [id])

  date        DateTime
  amountCents BigInt   // Integer cents (positive = credit, negative = debit)
  currency    String   @default("NZD")
  merchant    String
  description String
  type        String   // debit, credit
  status      String   // pending, posted

  rawData     Json     // Full Akahu API response
  importedAt  DateTime @default(now())

  overlay     TransactionOverlay?

  @@unique([externalId, accountId]) // Dedup key
  @@index([accountId, date])
  @@index([date])
}

model TransactionOverlay {
  transactionId String      @id
  transaction   Transaction @relation(fields: [transactionId], references: [id], onDelete: Cascade)

  notes         String?
  categoryId    String?
  category      Category?   @relation(fields: [categoryId], references: [id])

  isHidden      Boolean     @default(false)
  isTransfer    Boolean     @default(false)

  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt
}

model Category {
  id          String   @id @default(cuid())
  name        String
  type        String   // income, expense
  icon        String?
  color       String?
  isDefault   Boolean  @default(false) // Seed categories
  isArchived  Boolean  @default(false)
  sortOrder   Int      @default(0)

  parentId    String?
  parent      Category? @relation("CategoryHierarchy", fields: [parentId], references: [id])
  children    Category[] @relation("CategoryHierarchy")

  overlays    TransactionOverlay[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([type, isArchived])
}
```

**Key decisions:**
- `BigInt` for money (supports up to 9 quintillion cents)
- `Json` for rawData (preserves complete API response)
- Composite unique on transaction (date + amount + merchant + account in application logic)
- Separate overlay table (immutable transactions)
- Categories as data (user-customizable)

### Money Handling Utilities

```typescript
// src/domain/money/currency.ts
import Decimal from 'decimal.js';
import { dinero, add, subtract, multiply, toDecimal } from 'dinero.js';
import { NZD } from 'dinero.js/currencies';

export type Money = {
  amountCents: bigint;
  currency: string;
};

// Convert database BigInt to dinero money object
export function toDinero(money: Money) {
  return dinero({
    amount: Number(money.amountCents),
    currency: money.currency === 'NZD' ? NZD : NZD, // Extend for other currencies
  });
}

// Format money for display
export function formatMoney(money: Money): string {
  const d = toDinero(money);
  return toDecimal(d, ({ value, currency }) => `${currency.code} ${value}`);
}

// Safe arithmetic using decimal.js
export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error('Cannot add different currencies');
  }

  const sum = new Decimal(a.amountCents.toString())
    .add(new Decimal(b.amountCents.toString()));

  return {
    amountCents: BigInt(sum.toString()),
    currency: a.currency,
  };
}

// Convert dollars to cents for storage
export function dollarsToCents(dollars: number): bigint {
  // Use decimal.js to avoid float precision issues
  return BigInt(new Decimal(dollars).mul(100).toFixed(0));
}

// Convert cents to dollars for display (returns string to avoid float)
export function centsToDollars(cents: bigint): string {
  return new Decimal(cents.toString()).div(100).toFixed(2);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Next.js Pages Router | Next.js App Router | Next.js 13 (2022), stable in 15 | Server Components by default, simpler data fetching, layouts |
| NextAuth v4 | NextAuth v5 (Auth.js) | 2024 | Simplified API (single auth() function), better TypeScript support |
| Prisma 4 | Prisma 5/6 | 2023-2024 | JSON field support, TypedSQL (v5.19+), better performance |
| dinero.js v1 | dinero.js v2 | v2 alpha (2021-present) | Tree-shakeable, bigint support, better TypeScript |
| Docker Compose v1 | Docker Compose v2 | 2021, stable 2023 | Integrated into Docker CLI, better UX (`docker compose` vs `docker-compose`) |
| next/image (legacy) | next/image (13+) | Next.js 13 | Automatic optimization, layout shift prevention |

**Deprecated/outdated:**
- **Pages Router (`pages/` directory):** Still supported but App Router is future. Start new projects with `app/`
- **NextAuth v4:** Migrate to v5 for new projects. v4 API is more complex
- **Raw SQL with manual types:** Prisma migrations prevent production bugs
- **Dinero.js v1:** v2 is alpha but production-ready, smaller bundle size
- **docker-compose (hyphenated):** Use `docker compose` (space, integrated into Docker CLI)

## Open Questions

1. **Dinero.js v2 production readiness**
   - What we know: v2 in alpha since 2021, used by WooCommerce/Cypress, smaller bundle
   - What's unclear: Official production-ready timeline, breaking changes before v2.0.0 final
   - Recommendation: Use v2 alpha. Stable enough for production (major projects using it), benefits outweigh risks. Lock version in package.json, monitor releases.

2. **Akahu personal app limitations for single-user budget tracker**
   - What we know: $5k per payment limit, no webhooks, daily refresh only, 1 user
   - What's unclear: Impact of no webhooks on data freshness, whether daily refresh sufficient
   - Recommendation: Start with personal app (free, sufficient for v1). Manual refresh available. Upgrade to full app if webhooks needed or exceeds limits.

3. **Next.js standalone output vs standard build**
   - What we know: Standalone mode creates smaller production images (30-60% reduction)
   - What's unclear: Compatibility with all Next.js features, edge cases
   - Recommendation: Research standalone mode for production Dockerfile. Use standard build for development. Test both in Phase 1.

4. **Prisma seed timing in Docker**
   - What we know: Can seed via SQL in docker-entrypoint-initdb.d or via `prisma db seed` command
   - What's unclear: Best timing (on db init vs after app starts), idempotency strategy
   - Recommendation: SQL-based init for schema, `prisma db seed` for data. Init script creates tables, seed script run manually or in CI. Document in README.

## Sources

### Primary (HIGH confidence)

**Official Documentation:**
- [Next.js 15 Documentation](https://nextjs.org/docs) - App Router, project structure, API routes
- [Prisma ORM Documentation](https://www.prisma.io/docs/orm) - Schema, migrations, seeding
- [PostgreSQL Documentation](https://www.postgresql.org/docs/16/) - Data types, JSON support
- [Docker Documentation](https://docs.docker.com/) - Multi-stage builds, Compose, healthchecks
- [Akahu Developer Docs](https://developers.akahu.nz/docs) - Personal apps, authentication, API endpoints

**Official Repositories:**
- [GitHub: dinerojs/dinero.js](https://github.com/dinerojs/dinero.js) - v2 status, TypeScript support, API
- [GitHub: akahu-io/akahu-sdk-js](https://github.com/akahu-io/akahu-sdk-js) - SDK features, authentication

### Secondary (MEDIUM confidence)

**Technical Guides (2024-2026):**
- [Next.js Docker Setup with Hot Reload](https://medium.com/@elifront/best-next-js-docker-compose-hot-reload-production-ready-docker-setup-28a9125ba1dc)
- [Dockerizing Next.js with Multi-Stage Builds](https://johnnymetz.com/posts/dockerize-nextjs-app/)
- [Next.js 15 with NextAuth v5 Setup](https://medium.com/front-end-weekly/setting-up-authentication-in-next-js-15-using-nextauth-js-v5-264f54d5471f)
- [PostgreSQL & Prisma Guide 2026](https://www.coronium.io/blog/postgresql-prisma-comprehensive-guide-2025)
- [Docker Compose Health Checks](https://last9.io/blog/docker-compose-health-checks/)
- [Money Handling in JavaScript](https://frontstuff.io/how-to-handle-monetary-values-in-javascript)
- [Adapter Design Pattern in TypeScript](https://medium.com/@robinviktorsson/a-guide-to-the-adapter-design-pattern-in-typescript-and-node-js-with-practical-examples-f11590ace581)
- [Event Sourcing in TypeScript](https://softwarepatternslexicon.com/patterns-ts/10/3/)
- [Prisma Seeding Guide](https://www.robinwieruch.de/prisma-seeding-database/)
- [Docker Compose Service Dependencies](https://oneuptime.com/blog/post/2026-01-16-docker-compose-depends-on-healthcheck/view)

**Architecture Patterns:**
- [Next.js Project Structure Best Practices 2025](https://medium.com/@burpdeepak96/the-battle-tested-nextjs-project-structure-i-use-in-2025-f84c4eb5f426)
- [Next.js 15 Folder Structure Guide](https://www.wisp.blog/blog/the-ultimate-guide-to-organizing-your-nextjs-15-project-structure)

### Tertiary (LOW confidence - marked for validation)

None. All critical findings verified with official documentation or multiple reputable sources.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official docs, stable versions, widely adopted
- Architecture patterns: HIGH - Verified with official Next.js/Prisma docs, battle-tested in production
- Docker setup: HIGH - Official Docker docs, multiple verified guides
- Money handling: HIGH - Well-documented problem, standard solutions (decimal.js, dinero.js)
- Pitfalls: MEDIUM-HIGH - Based on common financial app mistakes, verified patterns

**Research date:** 2026-02-17
**Valid until:** 2026-04-17 (60 days for stable ecosystem)

**Notes:**
- Next.js 15, Prisma 6, and Node 22 LTS are stable releases
- dinero.js v2 in alpha but production-ready (major projects using it)
- Akahu SDK actively maintained
- Docker and PostgreSQL patterns are well-established
