# Phase 6: Tech Debt Cleanup - Research

**Researched:** 2026-02-22
**Domain:** Dead code removal, Next.js cache invalidation, nuqs SSR integration
**Confidence:** HIGH

## Summary

Phase 6 is a targeted cleanup phase with six discrete items: delete three orphaned files, remove `TransferConfirmBanner` dead code from the transactions page, add `revalidatePath('/reports')` to `assignCategory`, and fix the SSR filter flash on the transactions page.

All items were verified by codebase inspection. The three orphaned files (`currency.ts`, `transaction-detail.tsx`, `use-media-query.ts`) have zero imports anywhere in the codebase — they are safe to delete with no ripple effects. The `TransferConfirmBanner` is imported and conditionally rendered based on `pendingTransfers.length > 0`, but the query always uses `take: 0`, so the banner never renders; both the query and the conditional render block (including the import) can be removed. The `assignCategory` cache gap is a deliberate design decision (04-03 prior decision) — the audit calls for adding `revalidatePath('/reports')` specifically for cross-page consistency, which is additive and does not reverse the optimistic local-state pattern. The SSR flash is caused by the transactions page not reading `searchParams` at all on the server, while the client uses nuqs to restore URL state — this creates a window where the page renders all transactions before filters re-apply.

**Primary recommendation:** One plan (06-01) covering all six items as two tasks — file deletions first, then the three integration fixes — in dependency order.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | ^15.1.0 | Server components, revalidatePath, searchParams | Already in project |
| nuqs | ^2.8.8 | URL state management for filters | Already in project — `createSearchParamsCache` enables server-side reads |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| revalidatePath | built-in Next.js | Purge Next.js route cache after mutation | Any server action that mutates data read by cached routes |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| nuqs `createSearchParamsCache` for SSR | Raw `searchParams` prop parsing | nuqs cache is idiomatic (already using nuqs), raw parsing duplicates schema definitions |

**Installation:** No new packages needed — all libraries already in project.

## Architecture Patterns

### Recommended Project Structure

No structural changes. All edits are in existing files:

```
app/(authenticated)/transactions/
├── page.tsx                              # Add searchParams prop, SSR-read filters, pass to query
├── actions.ts                            # Add revalidatePath('/reports') to assignCategory
└── components/
    ├── transfer-confirm-banner.tsx        # DELETE
    └── transaction-detail.tsx             # DELETE

src/
├── domain/money/currency.ts              # DELETE
└── hooks/use-media-query.ts              # DELETE
```

### Pattern 1: Deleting Orphaned Files

**What:** Three files with zero consumers anywhere in the codebase.
**When to use:** When grep confirms zero imports.
**Verification:**
```bash
# Confirm zero imports before deleting
grep -r "currency" src/ app/ --include="*.ts" --include="*.tsx" | grep "import"
grep -r "use-media-query\|useMediaQuery" src/ app/ --include="*.ts" --include="*.tsx"
grep -r "transaction-detail\|TransactionDetail" src/ app/ --include="*.ts" --include="*.tsx" | grep "import"
```

**Confirmed dead (zero import references):**
- `/home/ubuntu/repos/other/budget-tracker-2.0/src/domain/money/currency.ts` — exports `Money`, `toDinero`, `formatMoney`, `addMoney`, `subtractMoney`, `multiplyMoney`, `dollarsToCents`, `centsToDollars`. None imported anywhere; the rest of the app uses `Intl.NumberFormat` directly for display.
- `/home/ubuntu/repos/other/budget-tracker-2.0/src/hooks/use-media-query.ts` — exports `useMediaQuery`. Never imported.
- `/home/ubuntu/repos/other/budget-tracker-2.0/app/(authenticated)/transactions/components/transaction-detail.tsx` — exports default `TransactionDetail`. Never imported. Functionality was merged into `transaction-row.tsx` during Phase 03-04 (component morphing decision).

### Pattern 2: Removing TransferConfirmBanner Dead Code

**What:** The banner component and query exist but can never trigger.
**Root cause:** In `transactions/page.tsx` line 88, the query uses `take: 0`, making `pendingTransfers` always an empty array. The conditional `{pendingTransfers.length > 0 && ...}` never renders. The component, import, and query are all dead code.

**What to remove from `page.tsx`:**
```typescript
// REMOVE: import line
import { TransferConfirmBanner } from "./components/transfer-confirm-banner";

// REMOVE: entire pendingTransfers query block (lines 79-89)
const pendingTransfers = await prisma.transaction.findMany({
  where: { ... },
  take: 0,
});

// REMOVE: entire conditional render block (lines 102-107)
{pendingTransfers.length > 0 && (
  <div className="p-6 md:p-8 lg:p-10 pb-0 max-w-7xl mx-auto w-full">
    <TransferConfirmBanner candidates={[]} />
  </div>
)}
```

**Then DELETE:** `/home/ubuntu/repos/other/budget-tracker-2.0/app/(authenticated)/transactions/components/transfer-confirm-banner.tsx`

**Verify `prisma` import still needed:** After removing the pendingTransfers query, check whether `prisma` is still used for `accounts` and `categories` queries in `page.tsx` — it is (lines 39-76), so the prisma import stays.

### Pattern 3: assignCategory revalidatePath Addition

**What:** `assignCategory` in `transactions/actions.ts` currently does NOT call `revalidatePath`. This means when a user assigns a category, the `/reports` page still shows stale cached data until the cache expires naturally.
**Prior decision (04-03):** "assignCategory does NOT call revalidatePath — UI updates optimistically via local state." This decision was about the `/transactions` page (optimistic update handles it). The `/reports` page is different — it is a separate server-rendered page that reads from the DB, and without `revalidatePath('/reports')`, categories assigned on the transactions page won't appear in reports until the cache expires.

**What to add to `assignCategory` in `actions.ts`:**
```typescript
import { revalidatePath } from "next/cache"; // add to imports

// Inside assignCategory, after the upsert succeeds:
revalidatePath('/reports');
return { success: true };
```

**Critical nuance:** The prior decision's intent was to avoid a full page refresh on `/transactions` (which would be jarring). Adding `revalidatePath('/reports')` only purges the reports cache — it does not cause the transactions page to re-render. This is safe and additive. The `/transactions` page itself still does NOT need `revalidatePath` because it uses optimistic local state. Only `/reports` needs it.

**Other actions audit:** `updateTransactionNotes` and `toggleTransferStatus` do not affect reports data — they don't change category data — so they don't need `revalidatePath('/reports')`.

### Pattern 4: SSR Filter Flash Fix

**What:** The transactions page fetches unfiltered data on the server, then the client reads URL params via nuqs and re-fetches filtered data. Users with bookmarked filtered URLs see a flash of all transactions before the filter re-applies.

**Root cause:** `TransactionsPage` (server component) accepts no `searchParams` prop and calls `getTransactions({ pageSize: 50 })` with no filters. Meanwhile, `useTransactionFilters` (client hook using nuqs) correctly reads URL state and triggers a client-side re-fetch via `useEffect`.

**Fix approach — nuqs `createSearchParamsCache`:** nuqs ^2.x provides `createSearchParamsCache` for reading URL params on the server. This lets `page.tsx` (server component) read the same URL params that the client hook uses, and pass them to the initial DB query.

**Implementation pattern:**
```typescript
// In a new file: src/lib/transaction-search-params.ts
import { createSearchParamsCache, parseAsString, parseAsArrayOf, parseAsIsoDateTime } from "nuqs/server";

export const transactionSearchParamsCache = createSearchParamsCache({
  search: parseAsString.withDefault(""),
  accounts: parseAsArrayOf(parseAsString).withDefault([]),
  dateFrom: parseAsIsoDateTime,
  dateTo: parseAsIsoDateTime,
  categoryId: parseAsString.withDefault(""),
});
```

```typescript
// In page.tsx server component:
export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const params = await transactionSearchParamsCache.parse(searchParams);

  const { transactions, hasMore } = await getTransactions({
    pageSize: 50,
    search: params.search || undefined,
    accountIds: params.accounts.length > 0 ? params.accounts : undefined,
    dateFrom: params.dateFrom ?? undefined,
    dateTo: params.dateTo ?? undefined,
    categoryId: params.categoryId || undefined,
  });

  // Also fetch summary with same filters
  const summary = await getTransactionSummary({
    search: params.search || undefined,
    accountIds: params.accounts.length > 0 ? params.accounts : undefined,
    dateFrom: params.dateFrom ?? undefined,
    dateTo: params.dateTo ?? undefined,
    categoryId: params.categoryId || undefined,
  });
  // ...
}
```

**Client-side skip-initial-mount guard:** `TransactionList` already has an `isInitialMount` ref that skips the first `useEffect` run to avoid double-fetching on initial load. When the SSR data is already filtered correctly, this guard prevents a redundant client-side re-fetch on mount.

**What NOT to change:** The `useTransactionFilters` hook, `SearchFilterBar`, `FilterControls` — they all remain client-only. The nuqs cache is used only in the server component to read the same params format.

**The `datePreset` param:** The `use-transaction-filters` hook also has `datePreset` in its state, but this is a UI convenience parameter — the actual filter uses `dateFrom`/`dateTo`. The server component only needs to read `dateFrom`/`dateTo` (not `datePreset`) to apply the filter. `datePreset` doesn't need to be in the server-side cache.

### Anti-Patterns to Avoid

- **Deleting files without grepping first:** Always confirm zero imports before deleting. The three target files were confirmed clean, but always verify.
- **Reversing the 04-03 optimistic-update decision:** Do NOT add `revalidatePath('/transactions')` to `assignCategory`. The transactions page uses optimistic local state — a revalidation would cause an unnecessary server re-fetch and potential flash.
- **Over-engineering the SSR fix:** Don't create a full Suspense boundary or loading skeleton for the SSR fix. The existing empty-state and loading patterns are sufficient. The fix is to read searchParams before the initial query.
- **Breaking the `isInitialMount` guard:** The client component skips the first useEffect run assuming SSR data is correct. After the fix, SSR data will be filtered, so the guard is even more important — do not remove it.
- **Forgetting to also filter the `summary` query in SSR:** The `getTransactionSummary` call on the server must receive the same filters as `getTransactions`, or the summary bar will show incorrect totals on initial load.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Server-side URL param reading | Custom searchParam parsing | `nuqs/server` `createSearchParamsCache` | Already using nuqs client-side; cache uses identical parser definitions, prevents schema drift |

**Key insight:** nuqs provides `createSearchParamsCache` specifically for this server/client symmetry problem. Using it means the server and client parse the same params with the same type coercions — no mismatch risk.

## Common Pitfalls

### Pitfall 1: Partial TransferConfirmBanner Removal
**What goes wrong:** Developer removes the import and component render, but forgets to remove the `pendingTransfers` prisma query — or vice versa.
**Why it happens:** Three separate locations to modify (import, query, conditional render).
**How to avoid:** Remove all three together in one atomic edit. Then delete the component file.
**Warning signs:** TypeScript error on `TransferConfirmBanner` identifier after import removed but render block still present.

### Pitfall 2: assignCategory revalidatePath Scope Creep
**What goes wrong:** Also adding `revalidatePath('/transactions')` or `revalidatePath('/')`, which would cause unnecessary server re-renders.
**Why it happens:** Instinct to revalidate broadly.
**How to avoid:** Only add `revalidatePath('/reports')`. The transactions page updates via optimistic local state — it does not need cache invalidation.

### Pitfall 3: nuqs Server Cache — Missing Import Path
**What goes wrong:** Importing from `nuqs` instead of `nuqs/server` for the server-side cache.
**Why it happens:** The client hook imports from `nuqs` directly.
**How to avoid:** Server-side cache MUST use `nuqs/server` import path (or `nuqs/adapters/next/app` for the adapter).

### Pitfall 4: SSR Fix Breaks isInitialMount Guard
**What goes wrong:** After the SSR fix, the initial transactions are now pre-filtered. If `isInitialMount` guard were removed, the client would re-fetch on mount even though SSR data is already correct.
**Why it happens:** The guard was added specifically to prevent double-fetch.
**How to avoid:** Leave `isInitialMount` guard untouched — it becomes more important after the SSR fix.

### Pitfall 5: currency.ts Depends on Unused Libraries
**What goes wrong:** Deleting `currency.ts` causes TypeScript errors if `dinero.js` or `decimal.js` have no other consumers.
**Why it happens:** These libraries were added for `currency.ts`.
**How to avoid:** After deleting `currency.ts`, run `npx tsc --noEmit`. The packages (`dinero.js`, `decimal.js`) remain in `node_modules` but unused — this is fine for v1. Do NOT remove them from `package.json` unless explicitly asked, as they may be intended for future use per the architecture decisions.

## Code Examples

Verified patterns from codebase inspection:

### Current assignCategory (needs addition)
```typescript
// Source: app/(authenticated)/transactions/actions.ts
export async function assignCategory(data: {
  transactionId: string;
  categoryId: string | null;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const validated = assignCategorySchema.parse(data);
    await prisma.transactionOverlay.upsert({
      where: { transactionId: validated.transactionId },
      update: { categoryId: validated.categoryId },
      create: { transactionId: validated.transactionId, categoryId: validated.categoryId },
    });
    // ADD: revalidatePath('/reports');
    return { success: true };
  } catch (error) { /* ... */ }
}
```

### TransactionsPage SSR Fix (target state)
```typescript
// Source: app/(authenticated)/transactions/page.tsx (target)
export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const params = await transactionSearchParamsCache.parse(searchParams);

  const { transactions, hasMore } = await getTransactions({
    pageSize: 50,
    search: params.search || undefined,
    accountIds: params.accounts.length > 0 ? params.accounts : undefined,
    dateFrom: params.dateFrom ?? undefined,
    dateTo: params.dateTo ?? undefined,
    categoryId: params.categoryId || undefined,
  });
  // ...
}
```

### nuqs Server Cache Definition (new file)
```typescript
// Source: nuqs ^2.x API — src/lib/transaction-search-params.ts
import {
  createSearchParamsCache,
  parseAsString,
  parseAsArrayOf,
  parseAsIsoDateTime,
} from "nuqs/server";

export const transactionSearchParamsCache = createSearchParamsCache({
  search: parseAsString.withDefault(""),
  accounts: parseAsArrayOf(parseAsString).withDefault([]),
  dateFrom: parseAsIsoDateTime,
  dateTo: parseAsIsoDateTime,
  categoryId: parseAsString.withDefault(""),
});
```

### Reports page already does SSR correctly (reference pattern)
```typescript
// Source: app/(authenticated)/reports/page.tsx (existing — already reads searchParams)
export default async function ReportsServerPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const params = await searchParams;
  const selectedMonthStr = params.month ?? currentMonthStr;
  // ... uses selectedMonthStr in DB queries
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| nuqs v1: `useQueryState` only client | nuqs v2: `createSearchParamsCache` for server-side | nuqs v2.0 release | SSR and client use same parser definitions — no duplication |
| Separate server/client param parsers | nuqs/server cache with identical parsers | nuqs v2+ | Single source of truth for URL param definitions |

**Deprecated/outdated:**
- `currency.ts`: Was created in Phase 01-02 as part of the money handling architecture (dinero.js + decimal.js). The app evolved to use `Intl.NumberFormat` for display formatting instead. The money arithmetic functions were never called.
- `transaction-detail.tsx`: Was the original inline detail component. Phase 03-04 merged it directly into `transaction-row.tsx` for component morphing UX. The file was never deleted.
- `use-media-query.ts`: Created as utility hook but never integrated into the responsive design — the app uses Tailwind CSS breakpoints instead.

## Open Questions

1. **Should `dinero.js` and `decimal.js` packages be removed from package.json after currency.ts deletion?**
   - What we know: `currency.ts` is the only consumer of these packages.
   - What's unclear: Whether they're planned for future use (Phase 01-02 decision: "Money arithmetic uses decimal.js and dinero.js").
   - Recommendation: Leave packages in `package.json` — removing them is out of scope for a cleanup phase and the decision explicitly named them as architecture choices. Flag as optional.

2. **Does the SSR fix require changes to `TransactionList`'s `isInitialMount` logic?**
   - What we know: Currently, `isInitialMount` skips the first useEffect run because SSR data is always unfiltered (so client already has the right data — it just needs to read filters from URL). After the fix, SSR data IS filtered, so the guard is still correct and important.
   - What's unclear: Nothing — the guard behavior is unchanged and correct after the fix.
   - Recommendation: Leave `isInitialMount` guard unchanged.

3. **Should `revalidatePath('/reports')` use `'layout'` type parameter?**
   - What we know: `revalidatePath(path, 'page')` is default. `revalidatePath(path, 'layout')` purges all pages under the layout.
   - What's unclear: Whether purging just the reports page or the entire reports layout tree is needed.
   - Recommendation: Use `revalidatePath('/reports')` (default page-level) — this purges the reports page cache without affecting other routes.

## Sources

### Primary (HIGH confidence)
- Direct codebase inspection — all files read and verified
- `app/(authenticated)/transactions/actions.ts` — assignCategory current implementation (no revalidatePath)
- `app/(authenticated)/transactions/page.tsx` — pendingTransfers take:0 pattern confirmed, no searchParams
- `src/domain/money/currency.ts` — zero import references confirmed via grep
- `src/hooks/use-media-query.ts` — zero import references confirmed via grep
- `app/(authenticated)/transactions/components/transaction-detail.tsx` — zero import references confirmed via grep
- `app/(authenticated)/reports/page.tsx` — reference pattern for correct SSR searchParams reading
- `app/providers.tsx` — NuqsAdapter already in use (nuqs ^2.8.8)

### Secondary (MEDIUM confidence)
- nuqs ^2.x `createSearchParamsCache` API — inferred from existing `NuqsAdapter` usage pattern and nuqs v2 API knowledge

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- File deletion safety: HIGH — zero imports confirmed via grep across entire codebase
- TransferConfirmBanner removal: HIGH — `take: 0` pattern confirmed in source, conditional render confirmed
- assignCategory revalidatePath: HIGH — current code confirmed, prior decision scope clarified (reports not transactions)
- SSR filter flash: HIGH — root cause confirmed (no searchParams prop, no filter reading), fix pattern clear from reports page reference
- nuqs server API: MEDIUM — based on NuqsAdapter already in use and v2 API knowledge; should verify `nuqs/server` import path works

**Research date:** 2026-02-22
**Valid until:** 2026-03-22 (stable codebase, no external API changes)
