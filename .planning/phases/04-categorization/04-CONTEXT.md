# Phase 4: Categorization - Context

**Gathered:** 2026-02-20
**Status:** Ready for planning

<domain>
## Phase Boundary

Enable users to categorize transactions manually or via priority-ordered rules, with default category hierarchy for NZ users. Includes: default categories, manual assignment, custom categories, rule creation, auto-categorization after sync, and rule priority reordering. Does NOT include: reporting, budgets, or spending insights (Phase 5).

</domain>

<decisions>
## Implementation Decisions

### Category hierarchy & defaults
- Flat list (one level, no nesting/subcategories)
- Separate lists for expense and income categories (not unified)
- Practical NZ default set (~12-15 categories) covering common spending patterns
- Each category has a color + emoji icon for visual scanning
- Default categories are locked (cannot rename, recolor, or archive them)
- Users create custom categories alongside defaults
- Custom categories can be archived but not permanently deleted
- Archiving a category moves its transactions to uncategorized (null)
- Uncategorized = null (no explicit "Uncategorized" category entity)

### Manual categorization UX
- Category assigned in the expanded detail view (not inline in collapsed row)
- Searchable dropdown picker for category selection (type to filter)
- Category badge (colored chip with emoji) shown on collapsed transaction row for visual scanning
- No bulk categorization — one transaction at a time; rules handle patterns
- No "create rule from this transaction" shortcut — rules managed from dedicated page

### Rule creation & management
- Rules managed from the dedicated Categories page (already in nav)
- Matching criteria: merchant name contains (case-insensitive text match)
- Single condition per rule (no compound conditions like merchant + amount)
- Drag-and-drop to reorder rule priority
- Each rule maps a text match to a category assignment

### Auto-categorization behavior
- Runs automatically after each bank sync completes
- Only applies to uncategorized transactions (manual categorization always wins)
- When multiple rules match, highest priority rule wins (first match in drag-ordered list)
- No visual indicator distinguishing auto-categorized vs manually categorized transactions

### Claude's Discretion
- Exact default NZ category list (names, emojis, colors) within the ~12-15 range
- Categories page layout and tab/section structure
- Searchable dropdown component implementation
- Drag-and-drop library choice
- Rule creation form design
- How auto-categorization integrates with the existing sync pipeline

</decisions>

<specifics>
## Specific Ideas

- Categories page already has a nav slot (one of the 4 locked navigation items: Dashboard, Transactions, Categories, Reports)
- Transaction rows already have an expand/collapse morph pattern from Phase 3 — category picker fits naturally in the expanded view
- Mercury-style aesthetic should carry through to category badges and the categories page

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 04-categorization*
*Context gathered: 2026-02-20*
