# Phase 5: Reporting - Research

**Researched:** 2026-02-21
**Domain:** Data visualization (Recharts), Prisma aggregation, Next.js 15 server/client split
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Chart & visualization style
- Donut chart for monthly category breakdown
- Total spending amount displayed in the donut center
- Legend list beside the chart: color dot + category name + amount + percentage
- Fixed color palette per category (same category always gets the same color across months)

#### Report layout & density
- Dashboard cards layout — grid of self-contained cards (spending donut, top categories, monthly trend)
- Hero stat cards at top: total spent, biggest category, change vs last month
- Category breakdown list sorted by amount (highest spending first)
- Clicking a category in the breakdown expands inline to show its transactions

#### Month-over-month comparison
- Line/area trend chart showing total monthly spending (single line, not per-category)
- Default time range: 6 months
- Arrow + percentage indicators for change vs last month (green arrow down = less spending, red arrow up = more spending)

#### Data scope & filtering
- Month picker with left/right arrows to step through months, current month as default
- Uncategorized transactions shown as an "Uncategorized" slice in the donut — visible reminder to categorize
- Expenses only in the donut and breakdown — income shown as a single summary number in hero stats
- All accounts combined — no account-level filtering

### Claude's Discretion
- Chart library choice (recharts, chart.js, etc.)
- Exact card grid layout and responsive breakpoints
- Loading skeleton design
- Empty state when no data exists for selected month
- How many transactions to show in the inline category expand

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| REPT-01 | User can view monthly spending breakdown by category | Recharts PieChart with innerRadius for donut, Prisma groupBy overlay.categoryId + _sum amountCents for the selected month, category color from DB schema |
| REPT-02 | User can compare spending between current and previous month | Recharts AreaChart/LineChart for 6-month trend, Prisma $queryRaw with DATE_TRUNC for month-by-month totals, hero stat arrow indicators with % change |
</phase_requirements>

---

## Summary

This phase adds a `/reports` page to the existing Next.js 15 / React 19 app. The nav item and icon (`BarChart3` from lucide-react) are already wired in `nav-items.ts` — only the page and its components are missing. The primary technical challenge is charting (Recharts in a "use client" context) and data aggregation (Prisma groupBy by category, plus raw SQL for month-over-month totals). Everything else — layout tokens, card design, skeleton, color conventions — has strong precedents in the existing codebase.

Recharts is the correct chart library choice for this stack. It is React-native (SVG-based), works cleanly as a "use client" client component receiving data as props from a Server Component page, supports Pie/Donut and Area charts natively, and is widely used with Next.js. Version 2.15+ has full React 19 peer-dependency support; latest stable is 3.7.0, but Recharts 3.x introduced a bug where Label components do not render inside PieChart — therefore **use Recharts 2.x (latest 2.x stable)** for the donut center-text requirement.

Data fetching follows the established page pattern: the Server Component page (`/app/(authenticated)/reports/page.tsx`) fetches all aggregated data, serializes BigInt values to `number`, and passes pre-computed arrays to client chart components as props. No client-side fetch or SWR is needed. The month selector will be URL state driven (via `nuqs`, already installed) so the selected month is shareable and SSR-compatible.

**Primary recommendation:** Install `recharts@^2.15` (not 3.x), use two targeted Prisma queries (groupBy for category breakdown, $queryRaw with DATE_TRUNC for monthly trend), and drive month navigation from URL search params via `nuqs`.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| recharts | ^2.15.x | Donut chart + Area trend chart | React-native SVG, React 19 compatible on 2.x, avoids Recharts 3.x Label bug |
| date-fns | ^4.1.0 (already installed) | startOfMonth, endOfMonth, format, subMonths, differenceInCalendarMonths | Already in use, provides all month arithmetic needed |
| nuqs | ^2.8.8 (already installed) | URL-synchronized month picker state | Already in use for transaction filters; same pattern applies |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | ^0.574.0 (already installed) | TrendingUp, TrendingDown, ChevronLeft, ChevronRight icons for arrows and month navigation | Already installed |
| Intl.NumberFormat | (built-in) | Currency formatting for chart tooltips and hero stats (NZD, en-NZ locale) | Same pattern as rest of app |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| recharts 2.x | recharts 3.x | 3.x has a confirmed bug where Label (center text) doesn't render inside PieChart — avoid for now |
| recharts 2.x | chart.js + react-chartjs-2 | Heavier, imperative API, less idiomatic in React ecosystem |
| recharts 2.x | visx | Much lower-level, far more boilerplate, overkill for two chart types |
| nuqs for month | useState + router.push | nuqs gives SSR-compatible URL state with zero-config; already in use |

**Installation:**
```bash
npm install recharts@^2.15
```
(All other dependencies are already installed)

---

## Architecture Patterns

### Recommended Project Structure
```
app/(authenticated)/reports/
├── page.tsx                          # Server Component — fetches data, passes to client
├── components/
│   ├── reports-page.tsx              # "use client" shell — month picker state, layout
│   ├── hero-stats.tsx                # Total spent, biggest category, MoM change cards
│   ├── spending-donut.tsx            # "use client" Recharts PieChart donut
│   ├── monthly-trend.tsx             # "use client" Recharts AreaChart
│   ├── category-breakdown.tsx        # Category list with inline expand
│   ├── category-transactions.tsx     # Inline transaction list for expanded category
│   └── report-skeleton.tsx           # Loading skeleton for card grid
src/services/reports/
├── report-query-service.ts           # Prisma queries: category breakdown + monthly trend
└── report-types.ts                   # TypeScript types for report data
```

### Pattern 1: Server Component Page + Client Component Charts

**What:** The `page.tsx` is an async Server Component that reads the selected month from `searchParams`, queries Prisma, serializes BigInt, and passes typed arrays to client components.

**When to use:** Always for this phase — Recharts requires "use client" because it uses browser APIs (ResizeObserver for ResponsiveContainer). The server component handles auth, data, and BigInt serialization; client components handle interactivity.

```typescript
// app/(authenticated)/reports/page.tsx
import { startOfMonth, endOfMonth, subMonths } from "date-fns";
import { getCategoryBreakdown, getMonthlyTrend } from "@/src/services/reports/report-query-service";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: { month?: string };
}) {
  // Parse selected month from URL (default: current month)
  const selectedMonth = searchParams.month
    ? new Date(searchParams.month + "-01")
    : startOfMonth(new Date());

  const monthStart = startOfMonth(selectedMonth);
  const monthEnd = endOfMonth(selectedMonth);

  // Fetch category breakdown for selected month (expenses only, exclude transfers)
  const categoryBreakdown = await getCategoryBreakdown(monthStart, monthEnd);

  // Fetch 6-month trend for MoM comparison
  const trendStart = startOfMonth(subMonths(selectedMonth, 5));
  const monthlyTrend = await getMonthlyTrend(trendStart, monthEnd);

  // BigInt -> number serialization (same pattern as transactions page)
  const serializedBreakdown = categoryBreakdown.map((row) => ({
    ...row,
    totalCents: Number(row.totalCents),
  }));

  const serializedTrend = monthlyTrend.map((row) => ({
    month: row.month,           // ISO string from DATE_TRUNC
    totalCents: Number(row.totalCents),
  }));

  return (
    <ReportsPage
      selectedMonth={monthStart.toISOString()}
      categoryBreakdown={serializedBreakdown}
      monthlyTrend={serializedTrend}
    />
  );
}
```

### Pattern 2: Prisma groupBy for Category Breakdown

**What:** Group TransactionOverlay records by categoryId, sum amountCents for expense transactions in date range, exclude transfers.

**When to use:** For the donut chart and category breakdown list — one query gets all needed data.

```typescript
// src/services/reports/report-query-service.ts
import { prisma } from "@/src/lib/db";

export async function getCategoryBreakdown(monthStart: Date, monthEnd: Date) {
  // Step 1: groupBy to get sum per categoryId
  const grouped = await prisma.transactionOverlay.groupBy({
    by: ["categoryId"],
    where: {
      transaction: {
        date: { gte: monthStart, lte: monthEnd },
        amountCents: { lt: 0 }, // expenses only (negative amounts)
      },
      isTransfer: false,
      categoryId: { not: null },
    },
    _sum: { /* NOTE: amountCents is on Transaction, not Overlay */ },
  });
  // LIMITATION: groupBy is on Overlay, but amountCents is on Transaction.
  // Use $queryRaw for this join aggregation instead (see Pattern 3).
}
```

**Important:** `amountCents` lives on `Transaction`, not on `TransactionOverlay`. Standard `groupBy` on Overlay cannot sum a field on a related model. **Use `$queryRaw` for the category breakdown as well** (Pattern 3).

### Pattern 3: $queryRaw for Both Aggregations

**What:** Both the category breakdown and monthly trend require a JOIN between Transaction and TransactionOverlay. Prisma's `groupBy` cannot aggregate across relations. Use tagged-template `$queryRaw` for both.

**When to use:** Any aggregation requiring JOIN + GROUP BY — both report queries fall here.

```typescript
// Source: Prisma docs + confirmed from community patterns

// Category breakdown (donut data)
export async function getCategoryBreakdown(monthStart: Date, monthEnd: Date) {
  const rows = await prisma.$queryRaw<Array<{
    categoryId: string | null;
    categoryName: string | null;
    categoryColor: string | null;
    categoryIcon: string | null;
    totalCents: bigint;
    transactionCount: bigint;
  }>>`
    SELECT
      c.id            AS "categoryId",
      c.name          AS "categoryName",
      c.color         AS "categoryColor",
      c.icon          AS "categoryIcon",
      SUM(ABS(t."amountCents"))  AS "totalCents",
      COUNT(t.id)                AS "transactionCount"
    FROM "Transaction" t
    JOIN "TransactionOverlay" o ON o."transactionId" = t.id
    LEFT JOIN "Category" c      ON c.id = o."categoryId"
    WHERE t.date >= ${monthStart}
      AND t.date <= ${monthEnd}
      AND t."amountCents" < 0
      AND o."isTransfer" = false
    GROUP BY c.id, c.name, c.color, c.icon
    ORDER BY "totalCents" DESC
  `;

  // Handle uncategorized (categoryId IS NULL — left join produces null row)
  return rows;
}

// Monthly trend (area chart data) — 6 months
export async function getMonthlyTrend(trendStart: Date, trendEnd: Date) {
  const rows = await prisma.$queryRaw<Array<{
    month: Date;
    totalCents: bigint;
  }>>`
    SELECT
      DATE_TRUNC('month', t.date) AS month,
      SUM(ABS(t."amountCents"))   AS "totalCents"
    FROM "Transaction" t
    JOIN "TransactionOverlay" o ON o."transactionId" = t.id
    WHERE t.date >= ${trendStart}
      AND t.date <= ${trendEnd}
      AND t."amountCents" < 0
      AND o."isTransfer" = false
    GROUP BY DATE_TRUNC('month', t.date)
    ORDER BY month ASC
  `;

  return rows;
}
```

**BigInt note:** `$queryRaw` returns PostgreSQL `BIGINT` columns as JavaScript `BigInt`. Both `SUM(...)` and `COUNT(...)` return `BigInt` in Prisma's raw query results. Convert to `number` in the page before passing to client components (same pattern as existing `serializeTransaction`).

**Uncategorized row:** When a transaction has no categoryId (overlay is null OR overlay.categoryId is null), the LEFT JOIN produces `categoryId = null`. The query above uses a JOIN (not LEFT JOIN) on overlay, so transactions with no overlay at all are excluded. To include uncategorized transactions (those with overlay but null categoryId, OR no overlay), the query needs adjustment — see Pitfall 2.

### Pattern 4: Recharts Donut with Center Text

**What:** Recharts `PieChart` + `Pie` with `innerRadius` for donut shape, `Cell` for per-slice colors, and a custom SVG `text` element for center total.

**When to use:** Spending donut card.

```typescript
// app/(authenticated)/reports/components/spending-donut.tsx
"use client";

import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip
} from "recharts";

// Category color comes from DB (category.color hex string).
// Uncategorized gets a fixed fallback color.
const UNCATEGORIZED_COLOR = "#9ca3af"; // gray-400

type DonutSlice = {
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  totalCents: number;
  percentage: number;
};

export function SpendingDonut({
  data,
  totalCents,
}: {
  data: DonutSlice[];
  totalCents: number;
}) {
  const formattedTotal = new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
  }).format(totalCents / 100);

  return (
    <div style={{ position: "relative", width: "100%", height: 240 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="totalCents"
            nameKey="categoryName"
            innerRadius={70}
            outerRadius={110}
            paddingAngle={2}
            startAngle={90}
            endAngle={-270}
          >
            {data.map((slice, index) => (
              <Cell
                key={slice.categoryId ?? "uncategorized"}
                fill={slice.categoryColor ?? UNCATEGORIZED_COLOR}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) =>
              new Intl.NumberFormat("en-NZ", {
                style: "currency",
                currency: "NZD",
              }).format(value / 100)
            }
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Center text — overlaid absolutely, avoids Recharts 3.x Label bug */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          textAlign: "center",
          pointerEvents: "none",
        }}
      >
        <div className="text-xs text-muted-foreground">Total</div>
        <div className="text-lg font-bold text-foreground financial-number">
          {formattedTotal}
        </div>
      </div>
    </div>
  );
}
```

**Key insight on center text:** Rather than fighting Recharts' `Label` component (broken in 3.x, finicky in 2.x), overlay an absolutely-positioned `div` over the `ResponsiveContainer`. This is the most robust approach and is used by shadcn/ui's chart patterns.

### Pattern 5: Recharts AreaChart for Monthly Trend

**What:** Single-line area chart showing total monthly spending over 6 months.

```typescript
// app/(authenticated)/reports/components/monthly-trend.tsx
"use client";

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";
import { format } from "date-fns";

type TrendPoint = {
  month: string; // ISO date string
  totalCents: number;
};

export function MonthlyTrend({ data }: { data: TrendPoint[] }) {
  const chartData = data.map((d) => ({
    label: format(new Date(d.month), "MMM"),
    totalCents: d.totalCents,
    totalDollars: d.totalCents / 100,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
        <defs>
          <linearGradient id="spendingGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(173 80% 40%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(173 80% 40%)" stopOpacity={0.0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 20% 88%)" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis
          tickFormatter={(v) =>
            new Intl.NumberFormat("en-NZ", {
              style: "currency",
              currency: "NZD",
              notation: "compact",
            }).format(v / 100)
          }
          tick={{ fontSize: 12 }}
        />
        <Tooltip
          formatter={(value: number) =>
            new Intl.NumberFormat("en-NZ", {
              style: "currency",
              currency: "NZD",
            }).format(value / 100)
          }
        />
        <Area
          type="monotone"
          dataKey="totalCents"
          stroke="hsl(173 80% 40%)"
          strokeWidth={2}
          fill="url(#spendingGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
```

### Pattern 6: Month Picker with nuqs

**What:** URL-synchronized month state using nuqs `useQueryState`. Left/right arrows step through months. Server Component reads `searchParams` on navigation.

```typescript
// app/(authenticated)/reports/components/reports-page.tsx
"use client";

import { useQueryState } from "nuqs";
import { format, addMonths, subMonths, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function ReportsPage({ /* props */ }) {
  const [monthParam, setMonthParam] = useQueryState("month", {
    defaultValue: format(startOfMonth(new Date()), "yyyy-MM"),
  });

  const selectedMonth = startOfMonth(new Date(monthParam + "-01"));
  const isCurrentMonth =
    format(selectedMonth, "yyyy-MM") === format(startOfMonth(new Date()), "yyyy-MM");

  return (
    <div>
      {/* Month picker */}
      <div className="flex items-center gap-2">
        <button onClick={() =>
          setMonthParam(format(subMonths(selectedMonth, 1), "yyyy-MM"))
        }>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span>{format(selectedMonth, "MMMM yyyy")}</span>
        <button
          onClick={() =>
            setMonthParam(format(addMonths(selectedMonth, 1), "yyyy-MM"))
          }
          disabled={isCurrentMonth}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      {/* ... rest of layout */}
    </div>
  );
}
```

**nuqs + Next.js 15:** nuqs works with the App Router. The `useQueryState` hook triggers a server navigation when the param changes, causing `page.tsx` to re-run with the new `searchParams`. The pattern is identical to `useTransactionFilters` already in the codebase.

### Pattern 7: Hero Stat Cards with MoM Arrows

**What:** Three cards at top: total spent this month, biggest category, % change vs last month. Arrow indicators match existing emerald/red color conventions.

```typescript
// Derive from data in page.tsx before passing down
const previousMonth = monthlyTrend[monthlyTrend.length - 2]; // second-to-last
const currentMonth = monthlyTrend[monthlyTrend.length - 1];  // last

const momChangePct = previousMonth?.totalCents > 0
  ? ((currentMonth.totalCents - previousMonth.totalCents) / previousMonth.totalCents) * 100
  : null;

// momChangePct < 0 = spent less (green, TrendingDown icon)
// momChangePct > 0 = spent more (red, TrendingUp icon)
```

### Anti-Patterns to Avoid
- **Putting Recharts components in Server Components:** Recharts uses `ResizeObserver` and requires DOM — always wrap in "use client".
- **Using Recharts 3.x for center-text donut:** The `Label` component inside `PieChart` is broken in Recharts 3.0. Use 2.x or the absolute-positioned overlay technique.
- **Standard Prisma `groupBy` for cross-relation aggregation:** Cannot sum `Transaction.amountCents` while grouping by `TransactionOverlay.categoryId` — requires `$queryRaw`.
- **Passing BigInt to client components:** BigInt is not JSON-serializable. Always convert to `number` in the Server Component before prop-passing (same as existing `serializeTransaction` pattern).
- **Fixed pixel chart sizes:** Always use `ResponsiveContainer` — required for the card grid layout to be responsive.
- **Color assignment in client:** Category colors come from the DB (`category.color` hex string). Do NOT assign colors by index — that would break the "fixed color per category" requirement across months.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Donut/Pie chart | Custom SVG arc math | `recharts` PieChart + Pie + Cell | Arc calculation, gap angles, interaction states are non-trivial |
| Area/Line chart | Custom SVG path | `recharts` AreaChart + Area | Smooth curves (monotone), axes, grid, tooltip — all included |
| Month arithmetic | Manual date math | `date-fns` startOfMonth, endOfMonth, subMonths, addMonths, format | Already installed; handles month boundaries correctly |
| URL state for month | useState + history.pushState | `nuqs` useQueryState | Already installed; gives SSR-compatible URL params, back button works |
| BigInt JSON serialization | Custom replacer | Existing `serializeBigInt` in `src/lib/json.ts` | Already built and tested in the codebase |

**Key insight:** Both chart types are available in a single `recharts` install. Do not add a second chart library.

---

## Common Pitfalls

### Pitfall 1: Recharts 3.x Label Bug in PieChart
**What goes wrong:** Center text label is invisible — `<Label position="center" />` inside `<Pie>` renders nothing in Recharts 3.x.
**Why it happens:** Recharts 3.0 rewrote state management and broke the Label component's rendering context inside PieChart. Known open GitHub issue #5985.
**How to avoid:** Install `recharts@^2.15` (2.x line). Alternatively, use an absolutely-positioned div overlay for center text (works in both 2.x and 3.x, more reliable anyway).
**Warning signs:** Donut renders but center is empty despite `<Label>` being present.

### Pitfall 2: Missing Uncategorized Transactions in Breakdown
**What goes wrong:** Transactions without a category assignment vanish from the donut — the "Uncategorized" slice is missing.
**Why it happens:** The JOIN between `Transaction` and `TransactionOverlay` on `o.transactionId = t.id` excludes transactions that have no overlay row at all. The query also excludes overlay rows where `categoryId IS NULL` if the GROUP BY is strict.
**How to avoid:** Use LEFT JOIN for overlay in the SQL: transactions with no overlay row OR with `categoryId IS NULL` both land in the "null category" group. Explicitly handle the null-category bucket in the result and label it "Uncategorized":
```sql
LEFT JOIN "TransactionOverlay" o ON o."transactionId" = t.id
LEFT JOIN "Category" c ON c.id = o."categoryId"
WHERE ... AND (o."isTransfer" = false OR o."isTransfer" IS NULL)
```
**Warning signs:** Total in donut doesn't match total income stat; "Uncategorized" slice is missing even though the Transactions page shows uncategorized items.

### Pitfall 3: BigInt Passing to Client Components Throws
**What goes wrong:** Server action or page throws "Do not know how to serialize a BigInt" at runtime.
**Why it happens:** `$queryRaw` returns `BigInt` for BIGINT/SUM columns. React Server Components serialize props as JSON before sending to client.
**How to avoid:** Explicitly convert `row.totalCents = Number(row.totalCents)` in the page before passing as props. The `Number()` conversion is safe here because financial amounts in cents will not exceed `Number.MAX_SAFE_INTEGER` (9 quadrillion NZD is not a concern).
**Warning signs:** Runtime error referencing "BigInt" in the Next.js error overlay.

### Pitfall 4: ResponsiveContainer Hydration Mismatch
**What goes wrong:** Server-rendered HTML shows a chart at 0-width, then client hydration shows a different size — causes Next.js hydration warning or layout shift.
**Why it happens:** `ResponsiveContainer` measures the DOM container using `ResizeObserver`, which is browser-only. On the server there is no DOM, so Recharts outputs zero dimensions.
**How to avoid:** Recharts components MUST be in "use client" components. Do not attempt to SSR chart components. The Server Component passes data as props; the client component renders the chart.
**Warning signs:** Hydration mismatch warnings in the browser console.

### Pitfall 5: Month Boundary Off-by-One
**What goes wrong:** Transactions at midnight on the first or last day of the month are excluded or double-counted.
**Why it happens:** `startOfMonth` gives `2026-02-01T00:00:00` and `endOfMonth` gives `2026-02-28T23:59:59.999`. The Prisma where clause uses `gte`/`lte`. If dates are stored as UTC in Postgres but compared in a different timezone, boundary transactions may land in the wrong month.
**How to avoid:** Use `date-fns` `startOfMonth` / `endOfMonth` consistently. Pass as UTC Date objects to Prisma. For the raw SQL use parameterized timestamps, not string interpolation. Verify by checking a transaction dated exactly on the first of the month.
**Warning signs:** MoM totals don't match what you'd manually calculate from the Transactions page.

### Pitfall 6: nuqs searchParams Mismatch with Recharts Data
**What goes wrong:** User changes month via nuqs → URL updates → page re-renders with new `searchParams` → but Recharts keeps showing old data due to React state not resetting.
**Why it happens:** If chart data is stored in local component state and initialized from props, changing props doesn't reset state.
**How to avoid:** Pass chart data directly as props all the way to chart components — don't copy into state. Use the `key` prop on chart components if necessary to force re-mount: `key={selectedMonth}`.
**Warning signs:** Month picker changes URL correctly but chart shows stale data.

---

## Code Examples

Verified patterns from official sources and codebase conventions:

### Category color from DB (already stored as hex)
```typescript
// Category model has: color String? — e.g., "#22c55e"
// Use directly in Cell fill — no index-based palette needed
<Cell key={slice.categoryId} fill={slice.categoryColor ?? "#9ca3af"} />
```

### BigInt conversion (established pattern in this codebase)
```typescript
// From app/(authenticated)/transactions/page.tsx — same pattern
const serializedBreakdown = categoryBreakdown.map((row) => ({
  ...row,
  totalCents: Number(row.totalCents),           // BigInt → number
  transactionCount: Number(row.transactionCount), // BigInt → number
}));
```

### NZD currency formatting (established pattern)
```typescript
// Same as transactions page and dashboard
const formatter = new Intl.NumberFormat("en-NZ", {
  style: "currency",
  currency: "NZD",
});
formatter.format(totalCents / 100); // input is number (post-BigInt conversion)
```

### MoM percentage and arrow indicator
```typescript
// Arrow direction: down = less spending = good (emerald)
//                 up = more spending = bad (red)
const isLess = momChangePct < 0;
const arrowIcon = isLess ? TrendingDown : TrendingUp;
const colorClass = isLess
  ? "text-emerald-600 dark:text-emerald-400"
  : "text-red-600 dark:text-red-400";
const label = `${Math.abs(momChangePct).toFixed(1)}% ${isLess ? "less" : "more"} than last month`;
```

### Inline expand for category transactions
```typescript
// Pattern: category row in breakdown list acts like TransactionRow compact/expanded
// Click toggles expandedCategoryId state
// Show up to N transactions (Claude's discretion — recommend 5-10)
const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

// Reuse TransactionRow (compact view only) for the expanded list
// OR a simpler inline list — no notes/category edit needed in this view
```

### Skeleton card pattern (matches existing)
```typescript
// Follows account-card-skeleton.tsx pattern
import { Skeleton } from "@/app/components/ui/skeleton";

function DonutSkeleton() {
  return (
    <div className="bg-surface rounded-xl border border-border p-6">
      <Skeleton className="h-4 w-24 mb-4" />
      <Skeleton className="h-48 w-48 rounded-full mx-auto" />
    </div>
  );
}
```

### Card grid layout (matches dashboard aesthetic)
```typescript
// Hero stats: 3 cards, responsive grid
<div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
  <HeroCard label="Total Spent" value={formattedTotal} />
  <HeroCard label="Biggest Category" value={biggestCategory?.categoryName ?? "—"} />
  <HeroCard label="vs Last Month" value={momLabel} trend={momChangePct} />
</div>

// Main content: donut left, trend right
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
  <SpendingDonutCard />
  <MonthlyTrendCard />
</div>

// Category breakdown: full width
<CategoryBreakdownCard />
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Fixed chart dimensions | `ResponsiveContainer` wrapping every chart | Recharts v1 → v2 | Required for responsive card grid |
| Recharts `Label` inside `PieChart` for center text | Absolute-positioned div overlay | Recharts 3.0 regression | Use overlay approach — works in all versions |
| Prisma `groupBy` across relations | `$queryRaw` with LEFT JOIN + DATE_TRUNC | Always been the case | Prisma groupBy cannot aggregate across relations |
| `new Date(dateString)` in server | `date-fns` `startOfMonth`/`endOfMonth` | Current best practice | Handles DST, month boundaries correctly |

**Deprecated/outdated:**
- Recharts `Customized` component: replaced in 3.x — but since we're using 2.x, it still exists; don't need it for this phase.

---

## Open Questions

1. **Include transactions with no overlay in "Uncategorized" slice?**
   - What we know: The schema allows `Transaction` rows with no `TransactionOverlay` at all (not just null categoryId). These are unambiguously uncategorized.
   - What's unclear: Whether to include them or exclude them as "not yet reviewed." The CONTEXT says "Uncategorized transactions shown as an Uncategorized slice."
   - Recommendation: Use LEFT JOIN to include ALL transactions without a confirmed category (no overlay OR overlay.categoryId IS NULL) in the Uncategorized bucket.

2. **Income summary number in hero stats — which query provides it?**
   - What we know: Hero stats show income as a summary number. The current `getTransactionSummary` in `transaction-query-service.ts` computes `totalInCents` (positive amounts) for arbitrary filters.
   - What's unclear: Whether to add income to the report query service or reuse `getTransactionSummary` with a date filter.
   - Recommendation: Add a simple `getMonthIncomeSummary(monthStart, monthEnd)` to the report query service — a single `prisma.transaction.aggregate` call with `amountCents: { gt: 0 }` and date range, mirroring the existing pattern.

3. **How many transactions to show in inline category expand?**
   - Claude's discretion area. Recommendation: Show most recent 10 transactions for the selected category/month. Add a "View all in Transactions" link that navigates to `/transactions?categoryId=X&dateFrom=...&dateTo=...` using the existing filter params.

---

## Sources

### Primary (HIGH confidence)
- Prisma schema at `prisma/schema.prisma` — `Transaction.amountCents BigInt`, `TransactionOverlay.categoryId`, `Category.color` — verified by direct file read
- Existing service patterns at `src/services/transactions/transaction-query-service.ts` — BigInt serialization, query structure
- `app/(authenticated)/transactions/page.tsx` — Server Component + BigInt serialization pattern
- `app/components/navigation/nav-items.ts` — `/reports` route and `BarChart3` icon already registered
- `package.json` — confirmed `date-fns ^4.1.0`, `nuqs ^2.8.8`, `lucide-react ^0.574.0` installed; `recharts` NOT installed
- `app/globals.css` + `tailwind.config.js` — design token names (primary, surface, muted-foreground, etc.)
- [Prisma groupBy docs](https://www.prisma.io/docs/orm/prisma-client/queries/aggregation-grouping-summarizing) — confirmed groupBy cannot aggregate across relations
- [Prisma $queryRaw docs](https://www.prisma.io/docs/orm/prisma-client/using-raw-sql/raw-queries) — confirmed BigInt return type for SUM/COUNT

### Secondary (MEDIUM confidence)
- [Recharts GitHub issue #5985](https://github.com/recharts/recharts/issues/5985) — confirmed Label bug in Recharts 3.0 PieChart; workaround is absolute div overlay or use 2.x
- [Recharts React 19 support](https://github.com/recharts/recharts/issues/4558) — recharts 2.15.x has React 19 as compatible peer dependency; latest 3.x is 3.7.0
- [GeeksForGeeks Recharts donut](https://www.geeksforgeeks.org/create-a-donut-chart-using-recharts-in-reactjs/) — `innerRadius` prop confirmed for donut shape
- [shadcn donut with text pattern](https://www.shadcn.io/patterns/chart-pie-donut-text) — confirmed absolute-positioned center text approach

### Tertiary (LOW confidence)
- WebSearch: nuqs + Next.js 15 navigation behavior — consistent with existing `use-transaction-filters.ts` hook in codebase (MEDIUM given codebase evidence)

---

## Metadata

**Confidence breakdown:**
- Standard stack (Recharts 2.x): HIGH — confirmed React 19 compat, confirmed 3.x Label bug from GitHub issue, `recharts` not yet in package.json
- Architecture (Server/Client split): HIGH — exact pattern already used by transactions page
- Data queries ($queryRaw): HIGH — Prisma docs confirm groupBy limitation; raw SQL pattern is PostgreSQL standard
- Pitfalls: HIGH — all verified from either codebase inspection or official GitHub issues
- Chart-specific patterns: MEDIUM — code examples derived from docs and verified patterns, not run against this codebase

**Research date:** 2026-02-21
**Valid until:** 2026-03-21 (recharts version landscape; everything else stable)
