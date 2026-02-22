# Phase 5: Reporting - Context

**Gathered:** 2026-02-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Provide monthly spending breakdown by category and month-over-month comparison to answer "where is my money going." Reports show expenses only (income as a summary number). Transfers are excluded. All accounts are combined — no per-account filtering. Budgeting, goals, and export are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Chart & visualization style
- Donut chart for monthly category breakdown
- Total spending amount displayed in the donut center
- Legend list beside the chart: color dot + category name + amount + percentage
- Fixed color palette per category (same category always gets the same color across months)

### Report layout & density
- Dashboard cards layout — grid of self-contained cards (spending donut, top categories, monthly trend)
- Hero stat cards at top: total spent, biggest category, change vs last month
- Category breakdown list sorted by amount (highest spending first)
- Clicking a category in the breakdown expands inline to show its transactions

### Month-over-month comparison
- Line/area trend chart showing total monthly spending (single line, not per-category)
- Default time range: 6 months
- Arrow + percentage indicators for change vs last month (green arrow down = less spending, red arrow up = more spending)

### Data scope & filtering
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

</decisions>

<specifics>
## Specific Ideas

- Hero stat cards match the existing Mercury-inspired aesthetic (teal/emerald gradient, clean card shadows)
- Direction indicators use the existing color conventions: emerald for positive outcomes (less spending), red for negative (more spending)
- Donut should feel modern and clean, consistent with the card-based design language already established in Dashboard and Transactions pages

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 05-reporting*
*Context gathered: 2026-02-21*
