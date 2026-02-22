# Phase 2: Banking Integration - Research

**Researched:** 2026-02-18
**Domain:** Banking API integration, background sync jobs, real-time UI updates
**Confidence:** HIGH

## Summary

This phase connects to Akahu (already integrated via AkahuAdapter), implements scheduled transaction syncing, and builds an accounts dashboard with real-time sync status. The key technical challenges are: (1) choosing a background sync mechanism that supports future notifications, (2) handling progressive UI updates during long sync operations, and (3) managing BigInt serialization for money values in API responses.

**Primary recommendation:** Use node-cron for hourly sync in Docker container (persistent Node.js process), API routes for sync endpoints (required for future webhook/notification integration), Server-Sent Events (SSE) for real-time progress updates, and Sonner for toast notifications.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Accounts Dashboard:**
- Card-based layout — one card per connected bank account
- Each card shows: account name, bank name, current balance, last sync time (relative), account type icon/badge
- Accounts ordered by bank institution, then alphabetically by name within each bank
- Total balance summary displayed at the top of the dashboard (single net figure, no type breakdown)
- Account types (savings, checking, credit card) visually distinguished with labels/icons
- Dashboard is the main/home page — first thing user sees after login
- Empty state: simple message — "No accounts connected. Configure Akahu credentials to get started."

**Sync Behavior:**
- Auto-sync every hour
- Sync mechanism: **To be determined by research** — needs to support future in-app notifications
- All accounts sync together in a single job (not per-account)
- Failed syncs show a warning badge on the affected account card with error details on click
- Silent retry on next scheduled sync after failure

**Sync Status & Controls:**
- Last sync time shown as relative time ("5 minutes ago") — updates dynamically
- Single global "Sync Now" button at the top of the dashboard (no per-account sync)
- After sync completes: toast notification ("Sync complete: 12 new transactions") with data updating in place

**Transaction Import:**
- First sync imports as much history as Akahu provides (no artificial limit)
- Large initial imports show progress to user ("Importing transactions... 150 found")
- Partial failures: import what works, skip bad transactions, log errors, show count of skipped
- Sync completion toast includes count of new transactions added

### Claude's Discretion

- Sync progress indicator design (spinner, progress bar, etc.) — **Research recommends Server-Sent Events for real-time progress**
- Exact card styling and spacing — **Research recommends Tailwind grid with mobile-first responsive design**
- Error state detail panel design
- Sync engine/mechanism choice (informed by research) — **Research recommends node-cron + API routes**

### Deferred Ideas (OUT OF SCOPE)

None specified — discussion stayed within phase scope

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| BANK-01 | App connects to Akahu via single-app mode (app token + user token from environment config) | **COMPLETE** — AkahuAdapter already implements this (Phase 1). Sync service will reuse getAkahuClient() + getUserToken() pattern. |
| BANK-02 | App auto-imports transactions from all connected accounts on a schedule | **node-cron** for hourly scheduling in Docker container. API route `/api/sync/execute` performs import. Prisma upsert with `@@unique([externalId, accountId])` handles deduplication. |
| BANK-03 | User can view current balance for each connected account | Fetch accounts via `akahuAdapter.getAccounts()`, map to UI cards. Balance already in `Account.balanceCents` (BigInt). Use custom JSON serializer for API responses. |
| BANK-04 | User can see sync status and last sync time per account | `Account.lastSyncAt` and `Account.syncStatus` fields. Use `date-fns formatDistanceToNow()` for relative time ("5 minutes ago"). Sync status: "pending", "success", "error". |
| BANK-05 | User can manually trigger a sync for any account | Server Action or API route POST `/api/sync/trigger`. Calls sync service, updates UI via Server-Sent Events for progress, shows toast on completion. |

</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| **akahu** | ^2.4.0 | Banking API SDK | Already integrated. Provides `accounts.list()`, `accounts.listTransactions()`, pagination via cursor. |
| **@prisma/client** | ^6.1.0 | Database ORM | Already integrated. Transaction dedup via `@@unique([externalId, accountId])`. BigInt native support. |
| **date-fns** | ^4.1.0 | Date utilities | Already integrated. `formatDistanceToNow({ addSuffix: true })` for relative time ("5 minutes ago"). |
| **node-cron** | ^3.0.3 | Cron scheduling | Lightweight (zero dependencies), works in persistent Node.js processes (Docker). Industry standard for simple scheduled tasks. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| **sonner** | ^1.7.0 | Toast notifications | Modern, lightweight toast library. Recommended by shadcn/ui. Zero dependencies, TypeScript-first, promise support built-in. |
| **exponential-backoff** | ^3.1.1 | API retry logic | Handles transient Akahu API failures. Exponential backoff for 5xx errors and rate limits (429). Skip retry for 4xx (except 429). |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| node-cron | BullMQ + Redis | BullMQ requires Redis infrastructure, overkill for simple hourly sync. Use BullMQ if sync becomes complex (per-account scheduling, job prioritization). |
| node-cron | Vercel Cron | Vercel Cron has 60-second timeout, insufficient for large transaction imports. Docker deployment supports long-running processes. |
| Sonner | react-hot-toast | Both excellent. Sonner preferred for shadcn/ui integration, smaller bundle size, better TypeScript support. |
| Server-Sent Events | Polling | SSE provides real-time updates with single persistent connection. Polling wastes bandwidth and increases server load. |

**Installation:**
```bash
npm install node-cron sonner exponential-backoff
npm install --save-dev @types/node-cron
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── services/
│   └── sync/
│       ├── sync-service.ts        # Core sync logic (fetch accounts/transactions, upsert to DB)
│       ├── sync-scheduler.ts      # node-cron setup, calls sync-service hourly
│       └── sync-types.ts          # SyncResult, SyncProgress, SyncError types
├── app/
│   ├── api/
│   │   └── sync/
│   │       ├── trigger/route.ts   # POST endpoint to manually trigger sync
│   │       └── progress/route.ts  # SSE endpoint for real-time progress updates
│   ├── dashboard/
│   │   ├── page.tsx               # Main accounts dashboard (Server Component)
│   │   ├── accounts-grid.tsx      # Client Component for account cards
│   │   └── sync-button.tsx        # Client Component for "Sync Now" button
│   └── layout.tsx                 # Add Sonner <Toaster /> here
└── lib/
    └── json.ts                    # BigInt JSON serializer
```

### Pattern 1: Sync Service with Progress Reporting
**What:** Sync service exports async generator that yields progress events
**When to use:** Large operations (transaction imports) where user needs feedback
**Example:**
```typescript
// Source: Research synthesis from SSE + async patterns
// src/services/sync/sync-service.ts

export interface SyncProgress {
  accountId: string;
  accountName: string;
  phase: 'accounts' | 'transactions' | 'complete';
  transactionsFound?: number;
  transactionsImported?: number;
}

export async function* syncAllAccounts(): AsyncGenerator<SyncProgress> {
  const adapter = new AkahuAdapter(getAkahuClient(), getUserToken());
  const accounts = await adapter.getAccounts();

  yield { phase: 'accounts', accountId: '', accountName: '', transactionsFound: accounts.length };

  for (const account of accounts) {
    // Upsert account to DB
    await prisma.account.upsert({
      where: { externalId_provider: { externalId: account.externalId, provider: 'akahu' } },
      update: { balanceCents: account.balanceCents, lastSyncAt: new Date(), syncStatus: 'success' },
      create: { /* ... */ }
    });

    // Fetch transactions (last 90 days for initial sync)
    const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const transactions = await adapter.getTransactions(account.externalId, since);

    yield {
      accountId: account.id,
      accountName: account.name,
      phase: 'transactions',
      transactionsFound: transactions.length
    };

    // Upsert transactions (dedup via @@unique([externalId, accountId]))
    let imported = 0;
    for (const txn of transactions) {
      await prisma.transaction.upsert({
        where: { externalId_accountId: { externalId: txn.externalId, accountId: account.id } },
        update: {},
        create: { /* ... */ }
      });
      imported++;
    }

    yield {
      accountId: account.id,
      accountName: account.name,
      phase: 'transactions',
      transactionsImported: imported
    };
  }

  yield { phase: 'complete', accountId: '', accountName: '', transactionsImported: 0 };
}
```

### Pattern 2: Server-Sent Events for Real-Time Progress
**What:** Next.js API route returns ReadableStream, client consumes via EventSource
**When to use:** Long-running operations where client needs live progress updates
**Example:**
```typescript
// Source: https://damianhodgkiss.com/tutorials/real-time-updates-sse-nextjs
// app/api/sync/progress/route.ts

import { syncAllAccounts } from '@/services/sync/sync-service';

export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const progress of syncAllAccounts()) {
          const data = `data: ${JSON.stringify(progress)}\n\n`;
          controller.enqueue(encoder.encode(data));
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    }
  });
}
```

**Client:**
```typescript
// app/dashboard/sync-button.tsx
'use client';

import { useState } from 'react';
import { toast } from 'sonner';

export function SyncButton() {
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    setSyncing(true);
    const eventSource = new EventSource('/api/sync/progress');

    eventSource.onmessage = (event) => {
      const progress = JSON.parse(event.data);
      if (progress.phase === 'complete') {
        toast.success(`Sync complete: ${progress.transactionsImported} new transactions`);
        eventSource.close();
        setSyncing(false);
      }
    };

    eventSource.onerror = () => {
      toast.error('Sync failed');
      eventSource.close();
      setSyncing(false);
    };
  }

  return <button onClick={handleSync} disabled={syncing}>Sync Now</button>;
}
```

### Pattern 3: node-cron Scheduler in Next.js
**What:** Initialize cron job in server startup file (app runs in Docker)
**When to use:** Scheduled background tasks in persistent server environments
**Example:**
```typescript
// Source: https://medium.com/@farmaan30327/running-a-scheduled-job-in-nextjs-with-node-cron-77f0433a713b
// src/services/sync/sync-scheduler.ts

import cron from 'node-cron';
import { syncAllAccounts } from './sync-service';

let schedulerInitialized = false;

export function initSyncScheduler() {
  // Prevent multiple initializations (Next.js HMR)
  if (schedulerInitialized) return;

  // Run every hour at minute 0
  cron.schedule('0 * * * *', async () => {
    console.log('[SYNC] Starting scheduled sync:', new Date().toISOString());
    try {
      for await (const progress of syncAllAccounts()) {
        if (progress.phase === 'complete') {
          console.log('[SYNC] Complete:', progress.transactionsImported, 'transactions');
        }
      }
    } catch (error) {
      console.error('[SYNC] Scheduled sync failed:', error);
    }
  });

  schedulerInitialized = true;
  console.log('[SYNC] Scheduler initialized: hourly at minute 0');
}

// Call in layout.tsx (Server Component) or server startup
// if (process.env.NODE_ENV !== 'test') initSyncScheduler();
```

### Pattern 4: BigInt JSON Serialization
**What:** Custom JSON.stringify replacer for Prisma BigInt fields
**When to use:** API routes returning Prisma models with BigInt columns
**Example:**
```typescript
// Source: https://github.com/prisma/prisma/discussions/9793
// src/lib/json.ts

export function serializeBigInt<T>(obj: T): string {
  return JSON.stringify(obj, (key, value) =>
    typeof value === 'bigint' ? value.toString() : value
  );
}

// Usage in API route:
// return new Response(serializeBigInt({ balanceCents: 123456n }), {
//   headers: { 'Content-Type': 'application/json' }
// });
```

### Pattern 5: Responsive Card Grid (Tailwind)
**What:** Mobile-first responsive grid with Tailwind utilities
**When to use:** Dashboard account cards, responsive layouts
**Example:**
```typescript
// Source: https://tailwindflex.com/@amit/responsive-card-grid
// app/dashboard/accounts-grid.tsx

export function AccountsGrid({ accounts }: { accounts: Account[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {accounts.map(account => (
        <div key={account.id} className="border rounded-lg p-6 shadow-sm">
          <h3 className="font-semibold">{account.name}</h3>
          <p className="text-sm text-gray-500">{account.type}</p>
          <p className="text-2xl font-bold">
            ${(Number(account.balanceCents) / 100).toFixed(2)}
          </p>
          <p className="text-xs text-gray-400">
            {formatDistanceToNow(account.lastSyncAt, { addSuffix: true })}
          </p>
        </div>
      ))}
    </div>
  );
}
```

### Anti-Patterns to Avoid
- **Don't use Server Actions for sync endpoints** — SSE requires API routes (Server Actions can't return ReadableStream). User wants future webhook/notification support, which requires HTTP endpoints.
- **Don't poll for sync status** — Use SSE for real-time updates instead of repeated API calls.
- **Don't store BigInt as strings in Prisma** — Prisma supports native BigInt columns. Store as BigInt, serialize only at API boundary.
- **Don't use global BigInt.prototype.toJSON** — Pollutes global namespace. Use explicit serializer function per API route.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Toast notifications | Custom notification manager with queue, timeouts, positioning | **Sonner** (1.7.0) | Handles toast queue, auto-dismiss, keyboard shortcuts, dark mode, stacking behavior. Deceptively complex (focus management, portal positioning, animation orchestration). |
| Relative time formatting | Custom date differ with plural rules, localization | **date-fns formatDistanceToNow()** | Edge cases: "less than a minute", "about 1 hour", locale support (50+ languages), DST handling. |
| API retry with backoff | Manual retry loop with setTimeout, delay calculation | **exponential-backoff** package | Handles jitter (prevent thundering herd), max attempts, abort signals, retry condition logic. 5 lines vs 50+ lines. |
| Cron scheduling | setInterval with manual time calculations | **node-cron** | Cron expressions (0 * * * *), timezone support, DST transitions, task overlap prevention. Testing nightmare if hand-rolled. |
| Server-Sent Events | WebSocket for unidirectional updates | **EventSource API + ReadableStream** | SSE simpler than WebSocket for one-way communication. Built-in reconnection, last-event-id support. WebSocket overkill for progress updates. |

**Key insight:** Background job infrastructure (cron, retries, notifications) has more edge cases than expected. Scheduling looks simple ("run every hour") but DST transitions, server restarts, and concurrent execution require careful handling. Use battle-tested libraries.

## Common Pitfalls

### Pitfall 1: BigInt Serialization in API Routes
**What goes wrong:** `JSON.stringify()` throws "Do not know how to serialize a BigInt" when returning Prisma models with BigInt fields
**Why it happens:** JavaScript BigInt is not JSON-serializable by default. Prisma returns native BigInt for `BigInt` columns.
**How to avoid:** Use custom serializer function with replacer that converts BigInt to string:
```typescript
// ❌ WRONG
export async function GET() {
  const accounts = await prisma.account.findMany();
  return Response.json(accounts); // Throws BigInt error
}

// ✅ CORRECT
export async function GET() {
  const accounts = await prisma.account.findMany();
  return new Response(
    JSON.stringify(accounts, (key, value) =>
      typeof value === 'bigint' ? value.toString() : value
    ),
    { headers: { 'Content-Type': 'application/json' } }
  );
}
```
**Warning signs:** Error message "Do not know how to serialize a BigInt", occurs when first fetching data with money amounts

### Pitfall 2: node-cron in Next.js Hot Module Replacement
**What goes wrong:** Cron jobs initialize multiple times during development, creating duplicate scheduled tasks
**Why it happens:** Next.js HMR reloads modules without restarting process, causing scheduler to re-initialize
**How to avoid:** Use singleton pattern with initialization flag:
```typescript
// ❌ WRONG
cron.schedule('0 * * * *', syncTask); // Runs multiple times in dev

// ✅ CORRECT
let initialized = false;
export function initScheduler() {
  if (initialized) return;
  cron.schedule('0 * * * *', syncTask);
  initialized = true;
}
```
**Warning signs:** Duplicate log messages, sync running multiple times per hour in development

### Pitfall 3: Akahu Transaction Pagination Not Handled
**What goes wrong:** Large accounts (1000+ transactions) only import first page, missing historical data
**Why it happens:** Akahu SDK returns paginated results. `accounts.listTransactions()` returns `{ items, cursor: { next } }`. Ignoring `cursor.next` means missing transactions.
**How to avoid:** Loop until cursor is null:
```typescript
// ❌ WRONG
const response = await client.accounts.listTransactions(token, accountId);
return response.items; // Only first page

// ✅ CORRECT
let allTransactions = [];
let cursor = null;
do {
  const response = await client.accounts.listTransactions(token, accountId, { cursor });
  allTransactions.push(...response.items);
  cursor = response.cursor.next;
} while (cursor !== null);
return allTransactions;
```
**Warning signs:** Missing transactions in database, transaction count much lower than expected, old transactions not appearing

### Pitfall 4: SSE Connection Not Closed After Completion
**What goes wrong:** EventSource connections remain open, causing memory leaks and browser connection limits
**Why it happens:** Client doesn't close EventSource after receiving "complete" event
**How to avoid:** Always close EventSource in success/error handlers:
```typescript
// ❌ WRONG
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.phase === 'complete') toast.success('Done');
  // EventSource still open!
};

// ✅ CORRECT
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.phase === 'complete') {
    toast.success('Done');
    eventSource.close(); // Clean up connection
  }
};
eventSource.onerror = () => {
  eventSource.close(); // Clean up on error too
};
```
**Warning signs:** Browser warns "too many connections", memory usage grows over time, network tab shows unclosed SSE connections

### Pitfall 5: Sync Failures Not Persisted to Database
**What goes wrong:** Sync fails (API timeout, network error) but Account.syncStatus remains "success", hiding issues
**Why it happens:** Error occurs after account upsert, syncStatus never updated to "error"
**How to avoid:** Wrap per-account sync in try-catch, update syncStatus accordingly:
```typescript
// ❌ WRONG
for (const account of accounts) {
  await prisma.account.update({ data: { syncStatus: 'success' } });
  await adapter.getTransactions(account.id, since); // Error here leaves status as "success"
}

// ✅ CORRECT
for (const account of accounts) {
  try {
    const transactions = await adapter.getTransactions(account.id, since);
    await prisma.account.update({ data: { syncStatus: 'success', lastSyncAt: new Date() } });
  } catch (error) {
    await prisma.account.update({ data: { syncStatus: 'error', rawData: { error: error.message } } });
    console.error(`Sync failed for ${account.name}:`, error);
  }
}
```
**Warning signs:** UI shows "success" but transactions missing, no error indicators on dashboard despite API failures

## Code Examples

Verified patterns from official sources:

### Akahu SDK: Fetch All Accounts
```typescript
// Source: https://github.com/akahu-io/akahu-sdk-js/blob/master/README.md
import { AkahuClient } from 'akahu';

const client = new AkahuClient({ appToken: process.env.AKAHU_APP_TOKEN });
const accounts = await client.accounts.list(userToken);

accounts.forEach(account => {
  console.log(account._id, account.name, account.balance?.current);
});
```

### Akahu SDK: Fetch Transactions with Pagination
```typescript
// Source: https://github.com/akahu-io/akahu-sdk-js/blob/master/README.md
import { AkahuClient } from 'akahu';

const client = new AkahuClient({ appToken: process.env.AKAHU_APP_TOKEN });
let allTransactions = [];
let cursor = null;

do {
  const page = await client.accounts.listTransactions(userToken, accountId, {
    start: '2024-01-01T00:00:00Z',
    cursor
  });
  allTransactions.push(...page.items);
  cursor = page.cursor.next;
} while (cursor !== null);

console.log(`Fetched ${allTransactions.length} transactions`);
```

### date-fns: Relative Time Formatting
```typescript
// Source: https://date-fns.org/ official docs
import { formatDistanceToNow } from 'date-fns';

const lastSync = new Date('2024-01-15T10:30:00Z');
const relative = formatDistanceToNow(lastSync, { addSuffix: true });
// Output: "5 minutes ago" or "about 2 hours ago"
```

### Prisma: Upsert with Composite Unique Key
```typescript
// Source: Prisma documentation https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types
// Deduplication pattern for transactions
await prisma.transaction.upsert({
  where: {
    externalId_accountId: {
      externalId: 'trans_abc123',
      accountId: 'acc_xyz789'
    }
  },
  update: {}, // Transaction immutable, no updates
  create: {
    externalId: 'trans_abc123',
    accountId: 'acc_xyz789',
    amountCents: BigInt(12345),
    date: new Date('2024-01-15'),
    merchant: 'Coffee Shop',
    description: 'Morning coffee',
    type: 'debit',
    status: 'posted',
    rawData: { /* full API response */ }
  }
});
```

### Next.js API Route: Server-Sent Events
```typescript
// Source: https://damianhodgkiss.com/tutorials/real-time-updates-sse-nextjs
// app/api/sync/progress/route.ts
export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial event
      controller.enqueue(encoder.encode('data: {"status":"started"}\n\n'));

      // Simulate progress updates
      for (let i = 0; i < 5; i++) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const data = `data: ${JSON.stringify({ progress: (i + 1) * 20 })}\n\n`;
        controller.enqueue(encoder.encode(data));
      }

      // Close stream
      controller.close();
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    }
  });
}
```

### Exponential Backoff for API Retries
```typescript
// Source: https://www.npmjs.com/package/exponential-backoff
import { backOff } from 'exponential-backoff';

async function fetchWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  return backOff(fn, {
    numOfAttempts: 3,
    startingDelay: 1000, // 1 second
    timeMultiple: 2,     // Exponential factor
    maxDelay: 10000,     // Max 10 seconds between retries
    retry: (error: any) => {
      // Retry on 5xx and 429 (rate limit), skip 4xx
      return error.status >= 500 || error.status === 429;
    }
  });
}

// Usage:
const accounts = await fetchWithRetry(() =>
  akahuAdapter.getAccounts()
);
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Polling for sync status | Server-Sent Events (SSE) | 2023-2024 | Reduced bandwidth usage, instant feedback, better UX. SSE native to browsers, no libraries needed. |
| WebSockets for notifications | SSE for one-way updates | 2022-2023 | Simpler architecture for unidirectional updates. WebSocket overkill for progress reporting. |
| BullMQ for all background jobs | node-cron for simple schedules | Ongoing | BullMQ powerful but heavy (requires Redis). For simple hourly tasks, node-cron sufficient. Use BullMQ for complex queuing needs. |
| Global BigInt.prototype.toJSON | Per-route serializer functions | 2024-2025 | Avoid polluting global prototype. Explicit serialization clearer, easier to debug. |
| react-hot-toast | Sonner | 2024-2025 | Sonner lighter, better TypeScript support, native promise handling, integrated with shadcn/ui. |

**Deprecated/outdated:**
- **Vercel Cron for long-running tasks** — 60-second timeout insufficient for large transaction imports. Use only for quick scheduled tasks.
- **setInterval for cron jobs** — Doesn't handle DST, time zones, overlapping executions. Use node-cron instead.
- **Manual SSE implementation** — Next.js 13+ App Router has built-in ReadableStream support. Don't need custom SSE libraries.

## Open Questions

1. **How should concurrent sync requests be handled?**
   - What we know: User can click "Sync Now" while hourly sync is running
   - What's unclear: Should second request queue, fail fast, or cancel first sync?
   - Recommendation: Use mutex/lock (simple boolean flag in memory). If sync in progress, return 409 Conflict with "Sync already running" message. Toast shows "Sync already in progress".

2. **How far back should initial sync import transactions?**
   - What we know: Akahu provides "as much history as available" (varies by bank, typically 6-12 months)
   - What's unclear: Should we limit initial import to reduce load?
   - Recommendation: Import all available history on first sync (no artificial limit per CONTEXT.md). Show progress for large imports. If performance issues arise, add configurable limit in env vars.

3. **Should sync schedule be configurable?**
   - What we know: Hourly sync specified in CONTEXT.md
   - What's unclear: Will user want to adjust frequency later?
   - Recommendation: Hardcode hourly (0 * * * *) for v1. Add env var `SYNC_CRON_SCHEDULE` in v2 if users request it. Simple is better for now.

## Sources

### Primary (HIGH confidence)
- [Akahu JavaScript SDK - npm](https://www.npmjs.com/package/akahu) - SDK installation and basic usage
- [Akahu SDK GitHub - README](https://github.com/akahu-io/akahu-sdk-js/blob/master/README.md) - API methods, pagination, TypeScript types
- [Akahu Account Model](https://developers.akahu.nz/docs/the-account-model) - Account structure, balance fields, types
- [Akahu Transaction Model](https://developers.akahu.nz/docs/the-transaction-model) - Transaction structure, fields, timestamps
- [Next.js API Routes Error Handling](https://makerkit.dev/blog/tutorials/nextjs-api-best-practices) - Error handling patterns
- [date-fns formatDistanceToNow](https://date-fns.org/) - Official documentation for relative time formatting
- [Prisma BigInt JSON Serialization](https://github.com/prisma/prisma/discussions/9793) - Official discussion on BigInt handling

### Secondary (MEDIUM confidence)
- [Real-Time Updates with SSE in Next.js 15](https://damianhodgkiss.com/tutorials/real-time-updates-sse-nextjs) - SSE implementation guide
- [Server-Sent Events in Next.js - Pedro Alonso](https://www.pedroalonso.net/blog/sse-nextjs-real-time-notifications/) - SSE patterns
- [Running Scheduled Jobs in Next.js with Node Cron](https://medium.com/@farmaan30327/running-a-scheduled-job-in-nextjs-with-node-cron-77f0433a713b) - node-cron setup
- [Exponential Backoff npm Package](https://www.npmjs.com/package/exponential-backoff) - Retry strategy implementation
- [Sonner - shadcn/ui](https://www.shadcn.io/ui/sonner) - Toast component documentation
- [Top 9 React Notification Libraries 2026](https://knock.app/blog/the-top-notification-libraries-for-react) - Toast library comparison
- [Tailwind CSS Responsive Card Grid](https://tailwindflex.com/@amit/responsive-card-grid) - Layout examples
- [Mastering Responsive Layouts with Tailwind Grid](https://codeparrot.ai/blogs/mastering-responsive-layouts-with-tailwind-grid-in-react) - Grid best practices

### Tertiary (LOW confidence)
- [Next.js Background Jobs Discussion](https://github.com/vercel/next.js/discussions/33989) - Community patterns (various approaches, not official)
- [Server Actions vs API Routes](https://www.wisp.blog/blog/server-actions-vs-api-routes-in-nextjs-15-which-should-i-use) - When to use each (community opinion)

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** - Akahu SDK already integrated, date-fns already installed, node-cron well-documented, Sonner recommended by shadcn/ui
- Architecture: **HIGH** - SSE pattern verified in Next.js 15 docs, node-cron pattern verified in multiple sources, BigInt serialization documented by Prisma
- Pitfalls: **MEDIUM-HIGH** - BigInt serialization confirmed in Prisma issues, pagination verified in Akahu SDK docs, SSE connection leaks documented, HMR duplication known Next.js issue

**Research date:** 2026-02-18
**Valid until:** 2026-03-20 (30 days - stack is stable)
