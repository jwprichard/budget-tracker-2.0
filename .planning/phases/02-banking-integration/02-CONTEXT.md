# Phase 2: Banking Integration - Context

**Gathered:** 2026-02-18
**Status:** Ready for planning

<domain>
## Phase Boundary

Connect to Akahu using single-app mode (app token + user token), sync transactions from all accounts, display account balances and sync status on the main dashboard. Transaction display/search/filtering belongs in Phase 3.

</domain>

<decisions>
## Implementation Decisions

### Accounts Dashboard
- Card-based layout — one card per connected bank account
- Each card shows: account name, bank name, current balance, last sync time (relative), account type icon/badge
- Accounts ordered by bank institution, then alphabetically by name within each bank
- Total balance summary displayed at the top of the dashboard (single net figure, no type breakdown)
- Account types (savings, checking, credit card) visually distinguished with labels/icons
- Dashboard is the main/home page — first thing user sees after login
- Empty state: simple message — "No accounts connected. Configure Akahu credentials to get started."

### Sync Behavior
- Auto-sync every hour
- Sync mechanism: **Researcher to investigate** — needs to support future in-app notifications, so the choice of background sync engine matters (node-cron, BullMQ, SSE, etc.)
- All accounts sync together in a single job (not per-account)
- Failed syncs show a warning badge on the affected account card with error details on click
- Silent retry on next scheduled sync after failure

### Sync Status & Controls
- Last sync time shown as relative time ("5 minutes ago") — updates dynamically
- Single global "Sync Now" button at the top of the dashboard (no per-account sync)
- Sync progress UX: Claude's discretion
- After sync completes: toast notification ("Sync complete: 12 new transactions") with data updating in place

### Transaction Import
- First sync imports as much history as Akahu provides (no artificial limit)
- Large initial imports show progress to user ("Importing transactions... 150 found")
- Partial failures: import what works, skip bad transactions, log errors, show count of skipped
- Sync completion toast includes count of new transactions added

### Claude's Discretion
- Sync progress indicator design (spinner, progress bar, etc.)
- Exact card styling and spacing
- Error state detail panel design
- Sync engine/mechanism choice (informed by research — must support future notifications)

</decisions>

<specifics>
## Specific Ideas

- Sync engine choice should consider future in-app notification support — user wants to eventually push notifications when syncs complete or issues occur
- Warning badge on account cards for failed syncs should be subtle but noticeable

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-banking-integration*
*Context gathered: 2026-02-18*
