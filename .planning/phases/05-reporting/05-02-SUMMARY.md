---
phase: 05-reporting
plan: 02
subsystem: reporting
tags: [reports, recharts, donut-chart, area-chart, category-breakdown, server-actions, inline-expand]
dependency_graph:
  requires:
    - src/services/reports/report-types.ts (CategoryBreakdownRow, MonthlyTrendPoint)
    - app/(authenticated)/reports/components/reports-page.tsx (placeholder slots to replace)
    - recharts@^2.15 (installed in plan 01)
    - date-fns (date formatting)
    - prisma/schema.prisma (Transaction, TransactionOverlay, Category)
  provides:
    - app/(authenticated)/reports/components/spending-donut.tsx
    - app/(authenticated)/reports/components/monthly-trend.tsx
    - app/(authenticated)/reports/components/category-breakdown.tsx
    - app/(authenticated)/reports/components/category-transactions.tsx
    - app/(authenticated)/reports/actions.ts
  affects:
    - /reports route (charts and breakdown now functional)
tech_stack:
  added: []
  patterns:
    - Recharts PieChart donut with absolute-positioned center text (avoids recharts Label bug)
    - Recharts AreaChart with linearGradient teal fill matching Mercury aesthetic
    - Server action pattern for client-component data fetching (getTransactionsForCategory)
    - Prisma OR relation filter for uncategorized bucket (overlay is null OR overlay.categoryId=null)
    - max-h CSS transition for expand/collapse animation
    - undefined sentinel for "nothing expanded" vs null for "uncategorized expanded"
key_files:
  created:
    - app/(authenticated)/reports/components/spending-donut.tsx
    - app/(authenticated)/reports/components/monthly-trend.tsx
    - app/(authenticated)/reports/components/category-breakdown.tsx
    - app/(authenticated)/reports/components/category-transactions.tsx
    - app/(authenticated)/reports/actions.ts
  modified:
    - app/(authenticated)/reports/components/reports-page.tsx
decisions:
  - Absolute-positioned div for donut center text avoids recharts Label bug (noted in plan; confirmed necessary)
  - Prisma top-level OR with nested relation filters used for uncategorized query (not OR inside overlay field)
  - undefined sentinel for no-expansion vs null for uncategorized expansion (null is a valid categoryId in breakdown)
  - Server action getTransactionsForCategory imported directly in client component via useEffect
metrics:
  duration: 2
  duration_unit: minutes
  completed_date: 2026-02-21
  tasks_completed: 2
  files_created: 5
  files_modified: 1
---

# Phase 05 Plan 02: Chart Visualizations and Category Breakdown Summary

Recharts donut chart with per-category DB colors + center total, teal area chart for 6-month trend, and interactive category breakdown with inline transaction expand — completing the /reports feature.

## What Was Built

### Task 1: Spending Donut Chart and Monthly Trend Area Chart

**`spending-donut.tsx`** — Client component wrapping Recharts PieChart:
- Donut via `Pie` with `innerRadius={70}` `outerRadius={110}` `paddingAngle={2}` `startAngle={90}` `endAngle={-270}`
- Each `Cell` gets `fill={slice.categoryColor ?? "#9ca3af"}` — uses per-category colors from DB; uncategorized shows as gray-400
- Center total text: absolutely-positioned `div` over the `ResponsiveContainer` (avoids recharts 3.x Label bug; reliable on 2.x too). Shows "Total" label and NZD-formatted amount.
- Legend list beside chart (flex layout, ~55%/flex-1 split): color dot, category name, NZD amount, percentage
- Empty state: "No spending data for this month" when data array is empty

**`monthly-trend.tsx`** — Client component wrapping Recharts AreaChart:
- 6-month spending area chart with teal gradient fill (`linearGradient id="spendingGradient"` from 30% opacity at top to 0 at bottom)
- Stroke: `hsl(173, 80%, 40%)` (teal-primary), `strokeWidth={2}`
- YAxis uses compact NZD formatter (`notation: "compact"`)
- Tooltip shows full NZD format
- Empty state when data is empty or all zeros

### Task 2: Category Breakdown + Inline Transactions + Reports Page Wiring

**`actions.ts`** — `"use server"` file with `getTransactionsForCategory(categoryId, monthStart, monthEnd)`:
- Fetches up to 10 expense transactions (`amountCents < 0`) in the month range
- `categoryId=null` uses top-level Prisma `OR: [{ overlay: { is: null } }, { overlay: { categoryId: null } }]` to capture uncategorized
- Returns serialized `TransactionForCategory[]` (BigInt to number, Date to ISO string)

**`category-transactions.tsx`** — Client component:
- `useEffect` calls `getTransactionsForCategory` on mount and when props change
- Skeleton loading state (3 animated pulse rows)
- Transaction rows: date (d MMM), merchant name, red NZD amount
- "View all in Transactions" link at bottom — links to `/transactions?categoryId=X&dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD` (uncategorized omits categoryId)

**`category-breakdown.tsx`** — Client component:
- State: `expandedCategoryId` — uses `undefined` as "nothing expanded" sentinel to distinguish from `null` (the uncategorized bucket's key)
- Each category row: color dot, emoji icon, name, NZD amount, percentage, chevron
- `max-h` CSS transition (0px / 400px) for smooth expand/collapse
- When expanded: renders `CategoryTransactions` with computed ISO monthStart/monthEnd

**`reports-page.tsx`** — Updated client shell:
- Replaced both placeholder chart divs with `<SpendingDonut>` and `<MonthlyTrend>`
- Replaced placeholder breakdown div with `<CategoryBreakdown>`
- Grid layout preserved: `lg:grid-cols-2` for charts, full-width breakdown below

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Wrong db import in actions.ts**
- **Found during:** Task 2 TypeScript check
- **Issue:** Plan said `import { db }` but the module exports `prisma`
- **Fix:** Changed import to `import { prisma } from "@/src/lib/db"`
- **Files modified:** `app/(authenticated)/reports/actions.ts`
- **Commit:** `0ab2c50` (included in task commit)

**2. [Rule 1 - Bug] Invalid Prisma OR inside relation filter**
- **Found during:** Task 2 TypeScript check
- **Issue:** `overlay: { OR: [...] }` is not valid Prisma syntax for relation filters
- **Fix:** Moved `OR` to the top-level `where` with nested relation filters: `OR: [{ overlay: { is: null } }, { overlay: { categoryId: null } }]`
- **Files modified:** `app/(authenticated)/reports/actions.ts`
- **Commit:** `0ab2c50` (included in task commit)

## Self-Check

### Files Created

- [x] app/(authenticated)/reports/components/spending-donut.tsx
- [x] app/(authenticated)/reports/components/monthly-trend.tsx
- [x] app/(authenticated)/reports/components/category-breakdown.tsx
- [x] app/(authenticated)/reports/components/category-transactions.tsx
- [x] app/(authenticated)/reports/actions.ts

### Files Modified

- [x] app/(authenticated)/reports/components/reports-page.tsx

### Commits

- [x] d329075: feat(05-02): create spending donut chart and monthly trend area chart
- [x] 0ab2c50: feat(05-02): create category breakdown with inline transaction expand, wire all charts into reports page

### TypeScript

- [x] `npx tsc --noEmit` passes with no errors

## Self-Check: PASSED
