---
phase: 05-reporting
plan: 01
subsystem: reporting
tags: [reports, recharts, query-service, bigint-serialization, nuqs, hero-stats]
dependency_graph:
  requires:
    - prisma/schema.prisma (Transaction, TransactionOverlay, Category models)
    - src/lib/db (prisma client)
    - nuqs (URL state for month picker)
    - date-fns (date math)
  provides:
    - src/services/reports/report-types.ts
    - src/services/reports/report-query-service.ts
    - app/(authenticated)/reports/ (page + components)
  affects:
    - /reports route (now renders real data)
tech_stack:
  added:
    - recharts@^2.15 (charting library — 2.x to avoid PieChart Label bug in 3.x)
  patterns:
    - prisma.$queryRaw with tagged template literals for parameterized SQL
    - LEFT JOIN overlay/category so uncategorized transactions are included
    - BigInt-to-number conversion in query service (not server component)
    - nuqs useQueryState with shallow: false for URL-driven month navigation
    - Promise.all for parallel data fetching in server component
key_files:
  created:
    - src/services/reports/report-types.ts
    - src/services/reports/report-query-service.ts
    - app/(authenticated)/reports/page.tsx
    - app/(authenticated)/reports/components/reports-page.tsx
    - app/(authenticated)/reports/components/hero-stats.tsx
    - app/(authenticated)/reports/components/report-skeleton.tsx
  modified:
    - package.json (recharts added)
decisions:
  - recharts@^2.15 pinned to 2.x to avoid confirmed PieChart Label bug in 3.x
  - LEFT JOIN for overlay/category ensures uncategorized transactions appear as their own bucket
  - BigInt converted to number in query service layer (not server component) for clean prop types
  - nuqs NuqsAdapter already at app root (providers.tsx) — no extra wrapping needed in reports
  - Promise.all for all three queries in parallel reduces page load time
  - momChangePct computed in server component and passed as prop (avoids client-side data duplication)
metrics:
  duration: 3
  duration_unit: minutes
  completed_date: 2026-02-21
  tasks_completed: 2
  files_created: 6
  files_modified: 1
---

# Phase 05 Plan 01: Reports Data Layer and Page Foundation Summary

Report data layer and page foundation: $queryRaw category breakdown with LEFT JOINs, 6-month trend, hero stats with MoM comparison, and URL-driven month picker via nuqs.

## What Was Built

### Task 1: recharts + Report Query Service + Types

Installed `recharts@^2.15` (pinned to 2.x to avoid the confirmed PieChart Label bug in 3.x).

Created `src/services/reports/report-types.ts` with three exported interfaces:
- `CategoryBreakdownRow`: category fields + totalCents + transactionCount
- `MonthlyTrendPoint`: ISO month string + totalCents
- `ReportData`: aggregated report data shape for page props

Created `src/services/reports/report-query-service.ts` with three exported functions:
- `getCategoryBreakdown(monthStart, monthEnd)`: LEFT JOIN Transaction -> TransactionOverlay -> Category, expenses only, excludes transfers, groups by category, sorted DESC by spend. LEFT JOIN ensures uncategorized transactions land in a null-category bucket rather than being dropped.
- `getMonthlyTrend(trendStart, trendEnd)`: expenses grouped by DATE_TRUNC('month'), sorted ASC. Covers 6-month window.
- `getMonthIncome(monthStart, monthEnd)`: uses `prisma.transaction.aggregate` (simpler, no cross-relation join needed for income totals).

All $queryRaw queries use parameterized tagged template literals (safe from SQL injection). BigInt values are converted to `number` in the service layer.

### Task 2: Reports Page, Client Shell, Hero Stats, Skeleton

**`app/(authenticated)/reports/page.tsx`** — async server component:
- Accepts `searchParams: Promise<{ month?: string }>` (Next.js 15 async pattern)
- Defaults to current month if no param
- Fetches all three data sources in `Promise.all` for parallel execution
- Computes `totalSpentCents`, `biggestCategory`, and `momChangePct` server-side
- Wraps `ReportsPage` in `Suspense` with `ReportSkeleton` fallback

**`reports-page.tsx`** — client shell:
- Uses `useQueryState("month", { shallow: false })` from nuqs for URL-synced month navigation
- Month picker: ChevronLeft / ChevronRight buttons with formatted "MMMM yyyy" label
- ChevronRight disabled when viewing current month (no future navigation)
- Grid layout: hero stats, 2-column chart slots (lg breakpoint), full-width category breakdown
- Chart slots show placeholder text — Plan 02 replaces with recharts components
- Category breakdown table is functional with colored category dots, icons, counts, and amounts

**`hero-stats.tsx`** — three stat cards:
- Total Spent: NZD formatted with Intl.NumberFormat, income as secondary line
- Biggest Category: emoji icon + name + amount
- vs Last Month: TrendingDown (emerald) for savings, TrendingUp (red) for increases, null state for no data

**`report-skeleton.tsx`** — loading skeleton matching page structure: header row, 3 hero card skeletons, 2 chart card skeletons, 1 breakdown skeleton.

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check

### Files Created

- [x] src/services/reports/report-types.ts
- [x] src/services/reports/report-query-service.ts
- [x] app/(authenticated)/reports/page.tsx
- [x] app/(authenticated)/reports/components/reports-page.tsx
- [x] app/(authenticated)/reports/components/hero-stats.tsx
- [x] app/(authenticated)/reports/components/report-skeleton.tsx

### Commits

- [x] 5301512: feat(05-01): install recharts and create report query service with types
- [x] 2a957dd: feat(05-01): create reports page, client shell, hero stats, and skeleton

### TypeScript

- [x] `npx tsc --noEmit` passes with no errors

## Self-Check: PASSED
