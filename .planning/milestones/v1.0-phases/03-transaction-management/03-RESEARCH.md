# Phase 3: Transaction Management - Research

**Researched:** 2026-02-18
**Domain:** Transaction list UI with virtualization, search/filter state management, and transfer detection
**Confidence:** HIGH

## Summary

This phase builds a transaction list interface with infinite scroll virtualization, URL-based filter state, and transfer detection logic. The user has locked in key UX decisions: relaxed card-style rows (not dense tables), grouped by date with sticky headers, inline expandable details, and filter-as-you-type search with URL persistence.

The technical domain spans three key areas: (1) performant rendering of large transaction lists using virtualization, (2) URL state management for bookmarkable/shareable filter states, and (3) database-efficient pagination with Prisma cursor-based queries. The existing stack (Next.js 15, React 19, Prisma, Tailwind, date-fns) already includes the necessary foundations.

Transfer detection requires matching transaction pairs across accounts using amount, date proximity, and account relationship logic. The user wants high-confidence transfers auto-approved with a sensible threshold, and lower-confidence transfers surfaced for manual confirmation.

**Primary recommendation:** Use TanStack Virtual v3 for list virtualization with sticky date headers, nuqs v2 for type-safe URL state management, and Prisma cursor-based pagination for database queries. Implement transfer detection as a service layer that scores potential matches and stores results in TransactionOverlay.isTransfer.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Transaction list display:**
- Relaxed card rows (Mercury/Wise style) — not dense table rows
- Each row shows: merchant icon (from Akahu), merchant name, amount, date, account name, category badge (placeholder for Phase 4)
- Transactions grouped by date with sticky date headers ("Today", "Yesterday", "Feb 15")
- Infinite scroll for loading more transactions
- Amounts color-coded: green for income, red for expenses, neutral for transfers
- Empty state: "No transactions yet — sync your accounts to get started" with Sync button (no manual add option)

**Transaction detail (expanded row):**
- Click/tap a row to expand inline (no modal or side panel)
- Expanded view shows: prominent merchant name + icon (larger than in row), full date/time, account, original bank description, editable notes field
- Merchant name/icon in expanded view acts as a button (future: navigates to merchant transaction page)
- Notes autosave on blur/typing pause — no explicit Save button

**Search & filtering:**
- Search bar in sticky header that collapses on scroll, reappears on scroll up
- Search is instant (filter-as-you-type with debounce)
- Search covers everything: merchant name, notes, amounts, account name
- Filters should feel simple and not overwhelming — Claude's discretion on filter UI pattern
- Date range: quick presets (Last 7 days, This month, Last month, Last 3 months) plus custom date picker
- Sort order: newest first, fixed (no sort controls)
- Filter/search state encoded in URL params (bookmarkable, persists on refresh)
- Results summary always visible: transaction count + total in + total out (e.g., "142 transactions — $3,240.00 in, $5,180.00 out")

**Transfer detection & display:**
- Transfers always shown in the list (no hide toggle), styled distinctly
- Bidirectional arrow icon replaces merchant icon for transfers, description shows "Transfer to/from [Account]"
- Transfer pairs linked — both sides visible as separate rows with arrow icons
- Auto-detect transfers with confidence scoring
- High-confidence transfers auto-approved (sensible default threshold, no settings UI yet)
- Lower-confidence transfers surfaced for user confirmation
- User can manually mark/unmark any transaction as a transfer via toggle in expanded view

**Deduplication:**
- Duplicates silently skipped during sync (no user notification)
- Duplicate skip events logged to database log table for tracking/debugging
- Uses externalId + accountId for dedup matching (already decided in Phase 2)

**Requirement change:**
- TXNS-04 (manual transaction entry) removed entirely — all transactions come from bank sync only

### Claude's Discretion

- Filter UI pattern (chips, dropdowns, or hybrid) — keep it simple and uncluttered
- Active filter state indicator design
- Loading skeleton design for infinite scroll
- Exact spacing, typography, and card styling within the existing design system
- Note editing UX details (click-to-edit vs always-editable field)
- Transfer confidence threshold default value
- Error state handling

### Deferred Ideas (OUT OF SCOPE)

- Merchant detail page (all transactions for a merchant) — future phase
- Transfer confidence threshold settings UI — future enhancement
- Fully automatic transfer detection (no confirmation) — evolve after initial release
- Saved/bookmarked filter presets — future enhancement
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| TXNS-01 | User can view a list of all transactions across accounts | TanStack Virtual for virtualized list, Prisma cursor pagination for efficient loading, grouped by date with sticky headers |
| TXNS-02 | User can search transactions by merchant name, amount, or date range | nuqs for URL state, debounced search with useCallback/useRef, Prisma full-text search or LIKE queries |
| TXNS-03 | User can filter transactions by account, category, or date range | nuqs parseAsArrayOf/parseAsIsoDateTime for URL state, Prisma where clauses, date-fns for date presets |
| TXNS-05 | User can edit notes on a transaction | Server action with Zod validation, optimistic updates with useOptimistic, debounced autosave on blur/pause |
| TXNS-06 | App deduplicates transactions during import (no double-counting) | Already implemented in Phase 2 sync-service.ts using Prisma unique constraint on externalId + accountId |
| TXNS-07 | App detects transfers between user's own accounts and excludes from spending | Transfer detection service using amount matching, date proximity (±2 days), bidirectional detection, confidence scoring stored in TransactionOverlay.isTransfer |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @tanstack/react-virtual | ^3.13.18 | List virtualization with sticky headers | Industry standard for React virtualization, modern API, supports sticky headers and grouped lists, active maintenance, better TypeScript support than react-window |
| nuqs | ^2.8.8 | Type-safe URL state management | Type-safe useState-like API for search params, 6kB gzipped, works with Next.js App Router, supports server components without prop drilling |
| date-fns | ^4.1.0 (installed) | Date formatting and manipulation | Already in project, v4 has first-class time zone support, provides isToday/isYesterday helpers and formatRelative for date grouping |
| Prisma Client | ^6.1.0 (installed) | Database queries with cursor pagination | Already in project, ORM for type-safe queries, built-in cursor-based pagination for infinite scroll |
| Zod | ^3.23.8 (installed) | Form validation for server actions | Already in project, de facto standard for TypeScript schema validation in Next.js |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| React 19 hooks | Built-in | useOptimistic for UI updates, useActionState for form state | Optimistic note editing, server action form handling |
| Lucide React | ^0.574.0 (installed) | Icons for UI | Already in project for merchant icons, arrows for transfers, filter UI |
| Sonner | ^2.0.7 (installed) | Toast notifications | Already in project, use for error states during autosave failures |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| TanStack Virtual | react-window | react-window is simpler/lighter but less flexible for sticky headers and dynamic grouping. TanStack Virtual v3 is current modern choice with better TypeScript and more features. |
| nuqs | Custom useSearchParams wrapper | Manual type casting error-prone, nuqs provides parsing/serialization out of box with Next.js integration |
| Cursor pagination | Offset pagination | Offset doesn't scale (O(n) skip performance), cursor maintains constant performance for large datasets. Tradeoff: cursor can't jump to arbitrary pages, but infinite scroll doesn't need it. |

**Installation:**
```bash
npm install @tanstack/react-virtual nuqs
# date-fns, zod, prisma already installed
```

## Architecture Patterns

### Recommended Project Structure

```
app/(authenticated)/
├── transactions/
│   ├── page.tsx                    # Server component: fetch initial data, URL params
│   ├── actions.ts                  # Server actions: update notes, mark transfer
│   └── components/
│       ├── transaction-list.tsx     # Client: infinite scroll + virtualization
│       ├── transaction-row.tsx      # Single transaction card
│       ├── transaction-detail.tsx   # Expanded inline detail view
│       ├── search-filter-bar.tsx    # Sticky header with search + filters
│       ├── filter-chips.tsx         # Active filter display
│       └── summary-bar.tsx          # Count + total in/out
src/
├── services/
│   └── transfers/
│       ├── transfer-detector.ts     # Transfer detection logic + scoring
│       └── transfer-types.ts        # Types for detection results
└── lib/
    └── hooks/
        ├── use-debounced-value.ts   # Debounce hook for search
        ├── use-scroll-direction.ts  # Detect scroll up/down for sticky header
        └── use-transaction-filters.ts # nuqs-based filter state hook
```

### Pattern 1: Infinite Scroll with Cursor Pagination

**What:** Load transactions in chunks using Prisma cursor-based pagination, append to list as user scrolls.

**When to use:** Large datasets where offset pagination would be slow, infinite scroll UX.

**Example:**
```typescript
// app/(authenticated)/transactions/page.tsx
import { prisma } from "@/src/lib/db";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: { cursor?: string; search?: string };
}) {
  const pageSize = 50;

  // Cursor-based pagination: fetch transactions > cursor
  const transactions = await prisma.transaction.findMany({
    take: pageSize,
    skip: searchParams.cursor ? 1 : 0, // Skip cursor itself
    cursor: searchParams.cursor ? { id: searchParams.cursor } : undefined,
    where: {
      // Apply search filters
      merchant: searchParams.search ? {
        contains: searchParams.search,
        mode: 'insensitive',
      } : undefined,
    },
    orderBy: { date: 'desc' }, // Must match cursor field sort
    include: {
      account: true,
      overlay: true,
    },
  });

  return <TransactionList initialData={transactions} />;
}
```

**Why cursor:** Constant performance O(1) regardless of page depth, compared to offset O(n) skip cost. See [Prisma Pagination docs](https://www.prisma.io/docs/orm/prisma-client/queries/pagination).

### Pattern 2: Virtualized List with Grouped Sticky Headers

**What:** Use TanStack Virtual with custom row rendering to show date group headers that stick during scroll.

**When to use:** Lists with 1000+ items that need grouping by category/date with sticky headers.

**Example:**
```typescript
// app/(authenticated)/transactions/components/transaction-list.tsx
"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef } from "react";
import { isToday, isYesterday, format } from "date-fns";

function getDateLabel(date: Date): string {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "MMM d"); // "Feb 15"
}

export default function TransactionList({ transactions }) {
  const parentRef = useRef<HTMLDivElement>(null);

  // Group transactions by date
  const grouped = groupByDate(transactions);

  // Flatten to rows: [header, txn1, txn2, header, txn3, ...]
  const rows = flattenGroupedData(grouped);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: (index) => {
      const row = rows[index];
      return row.type === 'header' ? 40 : 80; // Header vs transaction row
    },
    overscan: 5, // Buffer rows to prevent flash
  });

  return (
    <div ref={parentRef} className="h-screen overflow-auto">
      <div style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const row = rows[virtualRow.index];

          return (
            <div
              key={virtualRow.key}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: virtualRow.size,
                transform: `translateY(${virtualRow.start}px)`,
              }}
              className={row.type === 'header' ? 'sticky z-10 bg-background' : ''}
            >
              {row.type === 'header' ? (
                <h3 className="text-sm font-semibold text-muted-foreground px-4 py-2">
                  {row.label}
                </h3>
              ) : (
                <TransactionRow transaction={row.data} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

**Source:** [TanStack Virtual with sticky headers guide](https://mashuktamim.medium.com/building-sticky-headers-and-columns-with-tanstack-virtualizer-react-a-complete-guide-12123ef75334)

### Pattern 3: Type-Safe URL Filter State with nuqs

**What:** Manage search and filter state in URL params with type-safe parsing and serialization.

**When to use:** Filter/search UI that should be bookmarkable, shareable, and persist on refresh.

**Example:**
```typescript
// src/lib/hooks/use-transaction-filters.ts
"use client";

import { parseAsString, parseAsArrayOf, parseAsIsoDateTime } from "nuqs";
import { useQueryStates } from "nuqs";

export function useTransactionFilters() {
  const [filters, setFilters] = useQueryStates({
    search: parseAsString.withDefault(""),
    accounts: parseAsArrayOf(parseAsString).withDefault([]),
    dateFrom: parseAsIsoDateTime,
    dateTo: parseAsIsoDateTime,
  });

  return { filters, setFilters };
}

// app/(authenticated)/transactions/components/search-filter-bar.tsx
"use client";

import { useTransactionFilters } from "@/src/lib/hooks/use-transaction-filters";
import { useDebouncedValue } from "@/src/lib/hooks/use-debounced-value";

export default function SearchFilterBar() {
  const { filters, setFilters } = useTransactionFilters();

  // Debounce search to avoid URL thrashing on every keystroke
  const debouncedSearch = useDebouncedValue(filters.search, 300);

  return (
    <input
      type="search"
      value={filters.search}
      onChange={(e) => setFilters({ search: e.target.value })}
      placeholder="Search transactions..."
      className="..."
    />
  );
}
```

**Source:** [nuqs official docs](https://nuqs.dev)

### Pattern 4: Autosaving Notes with Server Actions

**What:** Server action for updating transaction notes, debounced on client, with optimistic UI updates.

**When to use:** Editable fields that should autosave without explicit Save button.

**Example:**
```typescript
// app/(authenticated)/transactions/actions.ts
"use server";

import { prisma } from "@/src/lib/db";
import { z } from "zod";

const updateNotesSchema = z.object({
  transactionId: z.string().cuid(),
  notes: z.string().max(500),
});

export async function updateTransactionNotes(data: z.infer<typeof updateNotesSchema>) {
  const parsed = updateNotesSchema.parse(data);

  await prisma.transactionOverlay.upsert({
    where: { transactionId: parsed.transactionId },
    create: {
      transactionId: parsed.transactionId,
      notes: parsed.notes,
    },
    update: {
      notes: parsed.notes,
    },
  });

  return { success: true };
}

// app/(authenticated)/transactions/components/transaction-detail.tsx
"use client";

import { useOptimistic, useCallback, useRef } from "react";
import { updateTransactionNotes } from "../actions";

export default function TransactionDetail({ transaction }) {
  const [optimisticNotes, setOptimisticNotes] = useOptimistic(
    transaction.overlay?.notes || "",
    (state, newNotes: string) => newNotes
  );

  const timeoutRef = useRef<NodeJS.Timeout>();

  const handleNotesChange = useCallback((notes: string) => {
    // Optimistic update
    setOptimisticNotes(notes);

    // Debounce server action
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      updateTransactionNotes({ transactionId: transaction.id, notes });
    }, 500);
  }, [transaction.id]);

  return (
    <textarea
      value={optimisticNotes}
      onChange={(e) => handleNotesChange(e.target.value)}
      placeholder="Add notes..."
      className="..."
    />
  );
}
```

**Source:** [Next.js Server Actions with validation](https://www.robinwieruch.de/next-forms/)

### Pattern 5: Sticky Header with Scroll Direction Detection

**What:** Hide search/filter bar on scroll down, reveal on scroll up using scroll direction detection.

**When to use:** Maximize content space while keeping navigation accessible.

**Example:**
```typescript
// src/lib/hooks/use-scroll-direction.ts
"use client";

import { useState, useEffect } from "react";

export function useScrollDirection() {
  const [scrollDirection, setScrollDirection] = useState<"up" | "down">("up");
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setScrollDirection("down");
      } else {
        setScrollDirection("up");
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  return scrollDirection;
}

// app/(authenticated)/transactions/components/search-filter-bar.tsx
"use client";

import { useScrollDirection } from "@/src/lib/hooks/use-scroll-direction";

export default function SearchFilterBar() {
  const direction = useScrollDirection();

  return (
    <div className={cn(
      "sticky top-0 z-20 bg-background border-b transition-transform duration-300",
      direction === "down" ? "-translate-y-full" : "translate-y-0"
    )}>
      {/* Search and filters */}
    </div>
  );
}
```

**Source:** [React sticky header hide/show pattern](https://www.codemzy.com/blog/react-sticky-header-disappear-scroll)

### Anti-Patterns to Avoid

- **Offset pagination for infinite scroll:** Performance degrades linearly with page depth. Use cursor-based pagination instead.
- **Rendering all transactions at once:** DOM nodes explode with 10k+ transactions. Use virtualization.
- **Directly mutating Transaction records:** Preserves audit trail. Use TransactionOverlay for user modifications.
- **Synchronous URL updates on every keystroke:** Causes history spam and performance issues. Debounce search input before updating URL.
- **Manual transfer detection on every render:** Expensive computation. Run detection as background job after sync, store results in database.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| List virtualization | Custom windowing logic | @tanstack/react-virtual | Sticky headers, dynamic heights, overscan buffering, scroll restoration—edge cases you'll discover after shipping |
| URL state management | Custom searchParams wrapper | nuqs | Type coercion, array serialization, type safety, SSR compatibility all solved |
| Debouncing | setTimeout in component | Custom hook with useRef/useCallback | Cleanup on unmount, stable function references, reusability |
| Date grouping labels | Manual if/else chains | date-fns isToday/isYesterday/formatRelative | i18n support, edge cases (DST, leap years), locale-aware formatting |
| Transfer detection algorithm | Custom heuristic logic | Service with configurable scoring | Amount matching, date windows, bidirectional detection, confidence thresholds—complex domain logic needs testing isolation |

**Key insight:** UI state management (virtualization, URL params, debouncing) has deep edge cases that only surface at scale. Use battle-tested libraries. Business logic (transfer detection) needs isolated testing—build as service, not inline.

## Common Pitfalls

### Pitfall 1: Virtualization Performance with Variable Heights

**What goes wrong:** List scroll becomes janky or rows jump around during scroll when estimated row heights don't match actual heights.

**Why it happens:** TanStack Virtual needs size estimates for unmeasured rows. If actual size differs significantly from estimate, it recalculates layout causing jumps.

**How to avoid:**
- Provide accurate `estimateSize` function (measure typical row heights in dev)
- Keep row heights as consistent as possible (avoid dynamic content that varies height wildly)
- Use `overscan` property (5-10 rows) to buffer measurement
- Consider fixed heights for transaction rows, variable only for expanded detail

**Warning signs:** Visible "popping" or jumping during scroll, scroll position jumping when new data loads.

### Pitfall 2: URL State Thrashing with Search Input

**What goes wrong:** Every keystroke updates URL, creating massive history spam. Browser rate-limits history.pushState, causing lost updates or console warnings.

**Why it happens:** Naively syncing input value directly to URL on every onChange event.

**How to avoid:**
- Debounce search input updates (300-500ms)
- Use nuqs `throttleMs` option for controlled update rate
- OR: keep search in local state, sync to URL only on blur/submit
- Consider using `replace` instead of `push` for search (don't pollute browser history)

**Warning signs:** Console warning "[nuqs] URL update rate-limited by the browser", back button requires many clicks to exit search, slow typing experience.

**Source:** [nuqs rate limiting issue](https://github.com/47ng/nuqs/issues/874)

### Pitfall 3: Cursor Pagination with Non-Unique Cursors

**What goes wrong:** Duplicate transactions appear in list, or some transactions get skipped during pagination.

**Why it happens:** Using non-unique field (like `date`) as cursor. Multiple transactions with same date cause cursor ambiguity.

**How to avoid:**
- Always use unique field for cursor (e.g., `id` or compound unique field)
- Prisma cursor requires orderBy to include cursor field
- For date-based sort, use compound orderBy: `[{ date: 'desc' }, { id: 'desc' }]` and cursor on `id`

**Warning signs:** Transactions appearing twice in list, gaps in transaction sequence, pagination loading wrong items.

**Source:** [Prisma cursor pagination requirements](https://www.prisma.io/docs/orm/prisma-client/queries/pagination)

### Pitfall 4: Server Action Validation Without Type Safety

**What goes wrong:** Runtime errors when invalid data reaches server action, or silent failures with no error feedback.

**Why it happens:** Skipping Zod validation or not handling parse errors properly.

**How to avoid:**
- Always validate server action inputs with Zod schemas
- Return structured error objects `{ success: false, error: string }` instead of throwing
- Use `useActionState` to surface errors in UI
- Log validation failures for debugging

**Warning signs:** Unhandled promise rejections in console, cryptic Prisma constraint errors reaching client, silent save failures.

### Pitfall 5: Transfer Detection False Positives/Negatives

**What goes wrong:** Regular transactions incorrectly marked as transfers (false positive), or actual transfers not detected (false negative).

**Why it happens:** Overly simplistic matching logic (amount + date only), or too strict matching that misses legitimate transfers with slightly different amounts/dates.

**How to avoid:**
- Multi-factor scoring: amount match (exact), date proximity (±1-2 days), account relationship (both belong to user)
- Confidence threshold: high confidence (95%+) auto-approve, medium (70-95%) surface for confirmation, low (<70%) don't mark
- Allow manual override in UI (toggle to mark/unmark as transfer)
- Log detection decisions for tuning algorithm

**Warning signs:** User complaints about incorrect transfer marking, spending reports don't match bank statements, duplicate counting of internal transfers.

## Code Examples

### Transaction List with Infinite Scroll

```typescript
// app/(authenticated)/transactions/components/transaction-list.tsx
"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { Transaction } from "@prisma/client";

interface TransactionListProps {
  initialTransactions: Transaction[];
  hasMore: boolean;
}

export default function TransactionList({
  initialTransactions,
  hasMore,
}: TransactionListProps) {
  const router = useRouter();
  const parentRef = useRef<HTMLDivElement>(null);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [loading, setLoading] = useState(false);

  // Load more transactions when scrolling near bottom
  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;

    setLoading(true);
    const cursor = transactions[transactions.length - 1]?.id;

    const response = await fetch(`/api/transactions?cursor=${cursor}`);
    const newTransactions = await response.json();

    setTransactions((prev) => [...prev, ...newTransactions]);
    setLoading(false);
  }, [transactions, loading, hasMore]);

  const virtualizer = useVirtualizer({
    count: transactions.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 80, // Average transaction row height
    overscan: 10,
  });

  // Detect when user scrolls near bottom
  const items = virtualizer.getVirtualItems();
  const lastItem = items[items.length - 1];

  if (lastItem && lastItem.index >= transactions.length - 5) {
    loadMore();
  }

  return (
    <div ref={parentRef} className="h-screen overflow-auto">
      <div style={{ height: virtualizer.getTotalSize() }}>
        {items.map((virtualRow) => {
          const transaction = transactions[virtualRow.index];

          return (
            <div
              key={virtualRow.key}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: virtualRow.size,
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              <TransactionRow transaction={transaction} />
            </div>
          );
        })}
      </div>

      {loading && (
        <div className="py-4 text-center text-muted-foreground">
          Loading more transactions...
        </div>
      )}
    </div>
  );
}
```

### Transfer Detection Service

```typescript
// src/services/transfers/transfer-detector.ts
import { prisma } from "@/src/lib/db";
import Decimal from "decimal.js";

interface TransferCandidate {
  transactionId: string;
  matchedTransactionId: string;
  confidence: number;
  reasons: string[];
}

export async function detectTransfers(
  userId: string
): Promise<TransferCandidate[]> {
  const candidates: TransferCandidate[] = [];

  // Fetch all user transactions in past 90 days (performance optimization)
  const transactions = await prisma.transaction.findMany({
    where: {
      account: { userId },
      date: {
        gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
      },
    },
    include: { account: true },
    orderBy: { date: "desc" },
  });

  // Group by absolute amount (transfers have opposite signs)
  const byAmount = new Map<string, typeof transactions>();

  for (const txn of transactions) {
    const absAmount = new Decimal(txn.amountCents.toString()).abs().toString();

    if (!byAmount.has(absAmount)) {
      byAmount.set(absAmount, []);
    }
    byAmount.get(absAmount)!.push(txn);
  }

  // Find potential transfer pairs
  for (const [amount, txns] of byAmount) {
    if (txns.length < 2) continue; // Need at least 2 for a transfer

    // Check all pairs
    for (let i = 0; i < txns.length; i++) {
      for (let j = i + 1; j < txns.length; j++) {
        const txn1 = txns[i];
        const txn2 = txns[j];

        // Transfer detection criteria
        const reasons: string[] = [];
        let confidence = 0;

        // 1. Opposite signs (debit/credit) - REQUIRED
        const amount1 = new Decimal(txn1.amountCents.toString());
        const amount2 = new Decimal(txn2.amountCents.toString());

        if (!amount1.plus(amount2).isZero()) continue;
        reasons.push("Opposite amounts");
        confidence += 40;

        // 2. Date proximity (within 2 days)
        const daysDiff = Math.abs(
          (txn1.date.getTime() - txn2.date.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (daysDiff <= 2) {
          reasons.push(`${daysDiff} days apart`);
          confidence += 30;
        } else if (daysDiff <= 7) {
          reasons.push(`${daysDiff} days apart`);
          confidence += 10;
        } else {
          continue; // Too far apart, skip
        }

        // 3. Different accounts (must be between user's own accounts)
        if (txn1.accountId !== txn2.accountId) {
          reasons.push("Between user accounts");
          confidence += 30;
        } else {
          continue; // Same account, not a transfer
        }

        // Store candidate
        candidates.push({
          transactionId: txn1.id,
          matchedTransactionId: txn2.id,
          confidence,
          reasons,
        });
      }
    }
  }

  return candidates;
}

export async function applyTransferDetection(
  userId: string,
  autoApproveThreshold = 80
): Promise<void> {
  const candidates = await detectTransfers(userId);

  for (const candidate of candidates) {
    // High confidence: auto-approve
    if (candidate.confidence >= autoApproveThreshold) {
      await markAsTransfer(candidate.transactionId, candidate.matchedTransactionId);
    }
    // Medium confidence: store for user review (future feature)
    // Low confidence: ignore
  }
}

async function markAsTransfer(txnId1: string, txnId2: string): Promise<void> {
  await prisma.$transaction([
    prisma.transactionOverlay.upsert({
      where: { transactionId: txnId1 },
      create: { transactionId: txnId1, isTransfer: true },
      update: { isTransfer: true },
    }),
    prisma.transactionOverlay.upsert({
      where: { transactionId: txnId2 },
      create: { transactionId: txnId2, isTransfer: true },
      update: { isTransfer: true },
    }),
  ]);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| react-window for virtualization | TanStack Virtual v3 | 2023-2024 | Better TypeScript, sticky headers, dynamic grouping support |
| Manual useSearchParams wrappers | nuqs with type-safe parsers | 2024 | Type safety, less boilerplate, SSR compatibility |
| useEffect for scroll detection | useScroll from Motion (optional) | 2024 | More declarative, better performance, but adds dependency |
| Offset pagination | Cursor-based pagination | Long-standing | Cursor scales to millions of rows, offset degrades linearly |
| React Hook Form for autosave | useOptimistic + server actions | 2023 (React 19) | Simpler for autosave use case, no form library needed for single field |

**Deprecated/outdated:**
- **react-virtualized:** Predecessor to react-window, unmaintained since 2019. Use TanStack Virtual instead.
- **Custom debounce utilities:** React 19 useTransition + useOptimistic patterns reduce need for manual debouncing in many cases.

## Open Questions

1. **Transfer detection frequency**
   - What we know: Should run after sync completes, not on every page load
   - What's unclear: Should it be part of sync-service.ts, or separate scheduled job?
   - Recommendation: Add transfer detection call at end of syncAllAccounts generator after all transactions imported. Keeps logic colocated with sync, runs automatically.

2. **Loading skeleton design**
   - What we know: Infinite scroll needs skeleton for loading states
   - What's unclear: Replicate transaction card skeleton or generic spinner?
   - Recommendation: Transaction card skeleton matching actual card structure (better perceived performance). Use Tailwind animate-pulse on background.

3. **Filter UI pattern (chips vs dropdowns)**
   - What we know: User wants "simple and not overwhelming"
   - What's unclear: Best pattern for account + category + date range filters
   - Recommendation: Date range as button with dropdown (preset + custom picker), accounts as multi-select dropdown, active filters shown as dismissible chips below search bar.

4. **Note editing: click-to-edit vs always-editable**
   - What we know: Autosave on blur/pause, no Save button
   - What's unclear: Should notes field always be visible in expanded view, or click pencil icon to make editable?
   - Recommendation: Always-editable textarea in expanded view. Simpler UX, one less click, matches "relaxed" design aesthetic.

## Sources

### Primary (HIGH confidence)

- [Prisma Pagination Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/pagination) - Cursor vs offset pagination performance
- [TanStack Virtual Documentation](https://tanstack.com/virtual/latest/docs/framework/react/react-virtual) - React virtualization API
- [nuqs Documentation](https://nuqs.dev) - Type-safe URL state management
- [date-fns Documentation](https://date-fns.org/) - Date formatting and relative date helpers
- [Next.js Server Actions Guide](https://nextjs.org/docs/app/guides/forms) - Form handling with server actions

### Secondary (MEDIUM confidence)

- [Efficient Prisma Pagination](https://mskelton.dev/blog/efficient-prisma-pagination) - Cursor vs offset performance analysis
- [Building Sticky Headers with TanStack Virtualizer](https://mashuktamim.medium.com/building-sticky-headers-and-columns-with-tanstack-virtualizer-react-a-complete-guide-12123ef75334) - Grouped list pattern
- [React Sticky Header Disappear on Scroll](https://www.codemzy.com/blog/react-sticky-header-disappear-scroll) - Scroll direction detection pattern
- [Next.js Server Actions with Validation](https://www.robinwieruch.de/next-forms/) - Zod validation pattern

### Tertiary (LOW confidence)

- [Transfer Detection Algorithm Discussion](https://www.aiaccountant.com/blog/detect-duplicate-bank-transactions) - General approaches, not React-specific
- [TanStack Virtual vs react-window comparison](https://mashuktamim.medium.com/react-virtualization-showdown-tanstack-virtualizer-vs-react-window-for-sticky-table-grids-69b738b36a83) - Community comparison, not official docs

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries verified from npm, official docs reviewed, active maintenance confirmed
- Architecture: HIGH - Patterns verified from official docs and established community practices, existing project structure reviewed
- Pitfalls: MEDIUM - Based on community experience and issue trackers, not from official docs warnings
- Transfer detection: MEDIUM - Algorithm logic based on financial domain knowledge, not verified against banking industry standards

**Research date:** 2026-02-18
**Valid until:** 2026-03-20 (30 days for stable ecosystem - React, Next.js, Prisma stable APIs)
