# Phase 3: Transaction Management - Context

**Gathered:** 2026-02-18
**Status:** Ready for planning

<domain>
## Phase Boundary

Display all imported transactions with search/filter, support note editing, handle deduplication during sync, and detect/display transfers between the user's own accounts. Manual transaction creation is explicitly out of scope (removed from requirements).

</domain>

<decisions>
## Implementation Decisions

### Transaction list display
- Relaxed card rows (Mercury/Wise style) — not dense table rows
- Each row shows: merchant icon (from Akahu), merchant name, amount, date, account name, category badge (placeholder for Phase 4)
- Transactions grouped by date with sticky date headers ("Today", "Yesterday", "Feb 15")
- Infinite scroll for loading more transactions
- Amounts color-coded: green for income, red for expenses, neutral for transfers
- Empty state: "No transactions yet — sync your accounts to get started" with Sync button (no manual add option)

### Transaction detail (expanded row)
- Click/tap a row to expand inline (no modal or side panel)
- Expanded view shows: prominent merchant name + icon (larger than in row), full date/time, account, original bank description, editable notes field
- Merchant name/icon in expanded view acts as a button (future: navigates to merchant transaction page)
- Notes autosave on blur/typing pause — no explicit Save button

### Search & filtering
- Search bar in sticky header that collapses on scroll, reappears on scroll up
- Search is instant (filter-as-you-type with debounce)
- Search covers everything: merchant name, notes, amounts, account name
- Filters should feel simple and not overwhelming — Claude's discretion on filter UI pattern
- Date range: quick presets (Last 7 days, This month, Last month, Last 3 months) plus custom date picker
- Sort order: newest first, fixed (no sort controls)
- Filter/search state encoded in URL params (bookmarkable, persists on refresh)
- Results summary always visible: transaction count + total in + total out (e.g., "142 transactions — $3,240.00 in, $5,180.00 out")

### Transfer detection & display
- Transfers always shown in the list (no hide toggle), styled distinctly
- Bidirectional arrow icon replaces merchant icon for transfers, description shows "Transfer to/from [Account]"
- Transfer pairs linked — both sides visible as separate rows with arrow icons
- Auto-detect transfers with confidence scoring
- High-confidence transfers auto-approved (sensible default threshold, no settings UI yet)
- Lower-confidence transfers surfaced for user confirmation
- User can manually mark/unmark any transaction as a transfer via toggle in expanded view

### Deduplication
- Duplicates silently skipped during sync (no user notification)
- Duplicate skip events logged to database log table for tracking/debugging
- Uses externalId + accountId for dedup matching (already decided in Phase 2)

### Requirement change
- TXNS-04 (manual transaction entry) removed entirely — all transactions come from bank sync only

### Claude's Discretion
- Filter UI pattern (chips, dropdowns, or hybrid) — keep it simple and uncluttered
- Active filter state indicator design
- Loading skeleton design for infinite scroll
- Exact spacing, typography, and card styling within the existing design system
- Note editing UX details (click-to-edit vs always-editable field)
- Transfer confidence threshold default value
- Error state handling

</decisions>

<specifics>
## Specific Ideas

- Merchant icons from Akahu should appear in every transaction row, not just expanded view
- Expanded merchant name/icon becomes a tappable button for future "all transactions by this merchant" page
- Summary bar with count + totals always visible — "142 transactions — $3,240.00 in, $5,180.00 out"
- Transfer detection should evolve toward fully automatic — start with confirm-based for low confidence, auto-approve for high confidence
- "financial-number" class from Phase 2.1 should be used for all amounts (tabular number alignment)

</specifics>

<deferred>
## Deferred Ideas

- Merchant detail page (all transactions for a merchant) — future phase
- Transfer confidence threshold settings UI — future enhancement
- Fully automatic transfer detection (no confirmation) — evolve after initial release
- Saved/bookmarked filter presets — future enhancement

</deferred>

---

*Phase: 03-transaction-management*
*Context gathered: 2026-02-18*
