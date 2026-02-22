# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-17)

**Core value:** Transactions flow in automatically from all bank accounts and get categorized without manual data entry.
**Current focus:** Phase 6: Tech Debt Cleanup

## Current Position

Phase: 6 of 6 (Tech Debt Cleanup)
Plan: 1 of 1 in current phase
Status: Complete
Last activity: 2026-02-22 — Completed 06-01-PLAN.md (dead code removal, revalidatePath fix, SSR filter flash fix)

Progress: [██████████] 100% (All phases complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 13
- Average duration: 64 min (1.1 hours)
- Total execution time: 13.9 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 3 | 469 min | 156 min |
| 02-banking-integration | 2 | 309 min | 155 min |
| 02.1-ui-ux-polish | 3 | 22 min | 7 min |
| 03-transaction-management | 5 | 37 min | 7 min |

**Recent Trend:**
- Last 5 plans: 03-01 (4 min), 03-02 (3 min), 03-03 (6 min), 03-04 (22 min), 03-05 (2 min)
- Trend: Efficient execution with established patterns, gap closure plans completed quickly

*Updated after each plan completion*
| Phase 03 P04 | 4 | 2 tasks | 4 files |
| Phase 03-transaction-management P06 | 2 | 2 tasks | 3 files |
| Phase 03-transaction-management P07 | 1 | 2 tasks | 2 files |
| Phase 04-categorization P01 | 2 | 2 tasks | 5 files |
| Phase 04-categorization P02 | 3 | 2 tasks | 9 files |
| Phase 04-categorization P03 | 3 | 2 tasks | 10 files |
| Phase 04-categorization P04 | 1 | 2 tasks | 3 files |
| Phase 05 P01 | 3 | 2 tasks | 6 files |
| Phase 05 P02 | 2 | 2 tasks | 6 files |
| Phase 05-reporting P03 | 1 | 1 tasks | 2 files |
| Phase 06-tech-debt-cleanup P01 | 5 | 2 tasks | 8 files |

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
- Tailwind CSS v3 instead of v4 (v3 provides stable config format required by plan) — 02.1-01
- Teal (173 80% 40%) and emerald (160 84% 39%) as primary/secondary colors per user decision — 02.1-01
- Light mode as default theme on first load (manual toggle, no system detection) — 02.1-01
- disableTransitionOnChange prevents flash artifacts during theme switch — 02.1-01
- Navigation locked to 4 page-level links: Dashboard, Transactions, Categories, Reports — 02.1-02
- Desktop sidebar width: 64 (expanded) / 20 (collapsed) with smooth transition — 02.1-02
- Mobile bottom tabs: clean 4-item layout, theme toggle placed elsewhere — 02.1-02
- Sidebar collapse state managed locally in authenticated layout — 02.1-02
- Active navigation highlights via pathname.startsWith() for consistent highlighting — 02.1-02
- Hero balance section uses bg-gradient-to-br from-primary to-secondary for teal-emerald gradient — 02.1-03
- Account cards use xl:grid-cols-3 breakpoint (1 mobile, 2 tablet, 3 desktop) — 02.1-03
- financial-number class applied to all balance amounts for tabular number alignment — 02.1-03
- Skeleton component follows shadcn/ui pattern with cn() for class composition — 02.1-03
- Sync button uses bg-primary (teal) not blue, matching Mercury aesthetic — 02.1-03
- Dashboard page header simplified to 'Dashboard' title, removing old app-level header — 02.1-03
- Dark mode hero gradient darkened to 35%/30% lightness (from 50%/45%) for richer appearance — 02.1-03
- Cursor-based pagination with compound orderBy (date DESC, id DESC) for stable pagination — 03-01
- Transfer confidence scoring: opposite amounts (40) + cross-account (30) + date proximity (10-35) — 03-01
- Auto-approve threshold 80%, review threshold 50% for transfer detection — 03-01
- Pre-fetch existing externalIds for accurate duplicate tracking during sync — 03-01
- Transfer detection runs automatically after each sync completes — 03-01
- nuqs with replace history and 300ms throttle to avoid URL history spam — 03-03
- useScrollDirection with 10px threshold and 100px top offset to prevent false triggers — 03-03
- Account institution name extracted from rawData.connection.name field — 03-03
- Filter controls use simple dropdowns/popovers (not complex filter panel) — 03-03
- Date presets: 7d, thisMonth, lastMonth, 3months, plus custom range — 03-03
- Virtualized list with estimated row sizes (48px headers, 96px rows, 500px expanded to prevent clipping) — 03-02
- Mercury-style relaxed card rows instead of dense table rows — 03-02
- Always-editable notes field with 500ms debounce autosave plus on-blur save — 03-02
- Color-coded amounts (emerald for income, red for expense, neutral for transfers) — 03-02
- Inline expansion within virtualized list (dynamic row height) — 03-02
- useScrollDirection accepts optional scrollContainerRef for non-window scroll events — 03-05
- SearchFilterBar moved into TransactionList to access parentRef locally — 03-05
- Pinned date header outside virtualizer with requestAnimationFrame throttled scroll handler — 03-05
- Inline date headers keep visual styling but remove sticky positioning (ineffective in virtualizer) — 03-05
- [Phase 03-04]: Component morphing: merged TransactionDetail into TransactionRow for true in-place morphing UX
- [Phase 03-04]: Dynamic measurement with virtualizer.measureElement for accurate virtualized row heights
- [Phase 03-04]: Summary fetched on initial load only (not pagination) to reduce query count
- [Phase 03-04]: SummaryBar moved inside TransactionList for component-level reactive state management
- [Phase 03-transaction-management]: Local search state debounce in SearchFilterBar keeps input responsive while avoiding URL re-renders on every keystroke
- [Phase 03-transaction-management]: max-h-0 + overflow-hidden for filter bar hide (collapses layout space; transform-only leaves blank gap)
- [Phase 03-transaction-management]: Inline conditional for skeleton guard preserves SearchFilterBar/SummaryBar mount state during loading
- [Phase 03-transaction-management 03-07]: Virtualizer gap: 2 controls row spacing instead of border-b on rows (avoids double-spacing)
- [Phase 03-transaction-management 03-07]: expandedIdRef pattern: assign ref.current = state each render so estimateSize closure always reads current value
- [Phase 03-transaction-management 03-07]: scrollTop-based first visible item: iterate allItems finding first item.start >= scrollTop instead of allItems[0].index (overscan-inclusive)
- [Phase 03-transaction-management 03-08]: Never call virtualizer.measure() manually when measureElement ref is in use — ResizeObserver handles automatic remeasure on size changes
- [Phase 03-transaction-management 03-08]: Always render scroll container div unconditionally — skeleton/empty states must render inside it, not replace it, to keep scroll listeners attached
- [Phase 03-transaction-management 03-07]: getItemKey uses transaction/header ID for stable cache keys that survive array mutations during expand/collapse
- [Phase 04-categorization 04-01]: CategorizationRule.priority has no unique constraint — batch reorder operations would conflict with a unique index
- [Phase 04-categorization 04-01]: Uncategorized defined as overlay=null OR overlay.categoryId=null; non-null categoryId is manual and always wins
- [Phase 04-categorization 04-01]: Auto-categorization errors in sync are non-fatal — try/catch logs and continues
- [Phase 04-categorization 04-01]: Category hierarchy (parentId/parent/children) removed from Category model — flat-list locked
- [Phase 04-categorization]: archiveCategory atomically nulls overlay categoryIds before setting isArchived=true via prisma.$transaction
- [Phase 04-categorization]: useId() passed to DndContext id prop prevents SSR/client hydration mismatch in dnd-kit
- [Phase 04-categorization]: Drag handle listeners on grip button only prevents accidental drag on row click targets
- [Phase 04-categorization 04-03]: CategoryPicker uses same backdrop/z-index pattern as FilterControls (fixed inset-0 z-30, panel z-40)
- [Phase 04-categorization 04-03]: assignCategory does NOT call revalidatePath — UI updates optimistically via local state (same as notes pattern)
- [Phase 04-categorization 04-03]: Categories fetched in server component page.tsx and passed as props — no client-side fetches, no waterfall
- [Phase 04-categorization 04-04]: React portal (createPortal to document.body) chosen over CSS overrides to escape virtualizer's contain:strict — modifying third-party library internals would be fragile
- [Phase 04-categorization 04-04]: useEffect([initialRules]) in RuleList bridges server revalidatePath re-render to local client state — prop-sync pattern
- [Phase 04-categorization 04-04]: prisma db seed added to Dockerfile.dev CMD (runtime) using upsert semantics — idempotent, safe for repeated container starts
- [Phase 05]: recharts@^2.15 pinned to 2.x — 3.x has confirmed PieChart Label bug
- [Phase 05]: LEFT JOIN overlay/category in getCategoryBreakdown so uncategorized transactions form their own bucket rather than being dropped
- [Phase 05]: BigInt converted to number in query service layer (not server component) for clean typed props
- [Phase 05]: Promise.all for parallel data fetching in reports page server component
- [Phase 05-02]: Absolute-positioned div for donut center text avoids recharts Label bug
- [Phase 05-02]: Prisma top-level OR with nested relation filters for uncategorized query (not OR inside overlay field)
- [Phase 05-02]: undefined sentinel for no-expansion vs null for uncategorized expansion (null is valid categoryId in breakdown)
- [Phase 05-reporting]: __uncategorized__ sentinel in URL distinguishes null category from no-filter; OR Prisma clause covers full uncategorized definition
- [Phase 06-01]: nuqs/server createSearchParamsCache for SSR filtering — excludes datePreset (UI-only param); server uses dateFrom/dateTo
- [Phase 06-01]: assignCategory calls revalidatePath('/reports') only — no /transactions revalidation (optimistic local state per Phase 04-03)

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

Last session: 2026-02-22
Stopped at: Completed 06-01-PLAN.md (dead code removal, revalidatePath fix, SSR filter flash fix)
Resume file: none — all plans complete

**Phase 5 complete:** 05-02 done — SpendingDonut (Recharts PieChart with per-category DB colors, absolute-positioned center total, side legend), MonthlyTrend (AreaChart with teal gradient, compact YAxis), CategoryBreakdown (interactive list with color dots, expand/collapse, inline transaction list via server action), CategoryTransactions (useEffect fetch, skeleton, View all link). All three charts wired into reports-page.tsx replacing placeholder slots. TypeScript clean, 5 files created, 1 modified.
**Gap closure 05-03 done:** __uncategorized__ sentinel wired through reports View All link and transaction-query-service OR clause (overlay is null / overlay.categoryId is null). UAT gap closed.
**Phase 6 complete (ALL PHASES COMPLETE):** 06-01 done — Deleted 4 orphaned files (currency.ts, use-media-query.ts, transaction-detail.tsx, transfer-confirm-banner.tsx), removed TransferConfirmBanner dead code (import + query + render), added revalidatePath('/reports') to assignCategory, created nuqs/server transactionSearchParamsCache, updated TransactionsPage to accept searchParams and filter SSR load. TypeScript clean.
