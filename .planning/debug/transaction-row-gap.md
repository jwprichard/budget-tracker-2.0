---
status: diagnosed
trigger: "Gap between transaction rows is inconsistent - sometimes present, sometimes not. Happens when clicking (expanding) or scrolling."
created: 2026-02-19T00:00:00Z
updated: 2026-02-19T00:00:00Z
---

## Current Focus

hypothesis: Multiple interacting causes - stale estimateSize closure, no getItemKey, and no gap system in virtualizer
test: Code analysis of virtualizer setup and row styling
expecting: Evidence of measurement desync and missing stable keys
next_action: Document root cause

## Symptoms

expected: Consistent visual spacing between all transaction rows at all times
actual: Gaps between rows are inconsistent - sometimes present, sometimes absent. Occurs when expanding/collapsing rows or scrolling.
errors: None (visual bug)
reproduction: Click to expand a transaction, then collapse it. Scroll through list. Gaps appear/disappear inconsistently.
started: Since virtualizer implementation

## Eliminated

(none needed - root causes identified on first pass)

## Evidence

- timestamp: 2026-02-19
  checked: transaction-list.tsx virtualizer setup (lines 138-151)
  found: |
    1. estimateSize uses expandedId from closure but expandedId is NOT in the
       useVirtualizer dependency/key. The virtualizer caches estimated sizes.
       When expandedId changes, virtualizer.measure() is called (line 169),
       but measure() only invalidates *measured* items, not *estimated* ones.
       Items that haven't been measured yet (outside viewport) still use the
       stale estimateSize closure's expandedId value.
    2. No `getItemKey` provided to useVirtualizer. Default is index-based.
       When virtualRows array changes (e.g., new data loaded, filters change),
       items shift indices but virtualizer thinks they're the same items with
       cached measurements from different content.
    3. No gap prop on virtualizer - gaps are achieved solely through CSS
       border-bottom (border-b border-border/50) on the row content, which
       creates a 1px line but no actual spacing between absolutely-positioned
       virtual items.
  implication: Three distinct issues causing inconsistent gaps

- timestamp: 2026-02-19
  checked: transaction-row.tsx styling (lines 157-211 compact, 215-341 expanded)
  found: |
    Both compact and expanded views use `border-b border-border/50` for visual
    separation. But since virtual items are absolutely positioned with
    translateY(item.start), the visual gap between items is entirely determined
    by the difference between one item's start+measuredHeight and the next
    item's start. If measurement is off by even 1px, the border-bottom of one
    row overlaps with or separates from the next row's top edge.
  implication: No explicit gap in virtualizer means gaps depend entirely on measurement accuracy

- timestamp: 2026-02-19
  checked: transaction-list.tsx line 168-170, the measure() call on expandedId change
  found: |
    virtualizer.measure() is called in a useEffect when expandedId changes.
    This resets all measurements, forcing re-measurement on next render.
    However, the estimateSize function still captures the OLD expandedId
    until React re-renders with the new virtualizer instance. During the
    transition frame, items may be positioned using stale estimates.
  implication: Brief layout flash during expand/collapse

- timestamp: 2026-02-19
  checked: transaction-list.tsx line 295-297, measureElement ref
  found: |
    ref={virtualizer.measureElement} is correctly applied to wrapper divs.
    However, the wrapper div has no explicit height - it relies on content
    height. When a TransactionRow transitions between expanded/collapsed,
    the DOM height changes but measureElement only fires on mount/resize
    observer, not on every content change within the element.
  implication: If expanded content renders progressively (e.g., textarea, images), measured height may be captured before final height is reached

## Resolution

root_cause: |
  THREE interacting root causes create inconsistent gaps:

  **RC1 (Primary): No `gap` prop on virtualizer, gaps depend on pixel-perfect measurement**
  File: transaction-list.tsx, lines 138-151
  The virtualizer has no `gap` property set. Virtual items are absolutely positioned
  at `translateY(item.start)` where item.start = previous item's start + previous
  item's size. Any measurement inaccuracy (even 1px) causes visible overlap or gap
  between rows. The `border-b` CSS on rows creates a visual line but doesn't create
  actual spacing between virtual items.

  **RC2 (Contributing): Stale `estimateSize` closure over `expandedId`**
  File: transaction-list.tsx, lines 141-149
  The estimateSize callback closes over `expandedId` state. When expandedId changes,
  virtualizer.measure() is called (line 169), but the estimateSize function still
  references the previous expandedId value until the virtualizer is re-created.
  Items that need re-estimation (not yet measured by DOM) get wrong size estimates,
  causing position calculation errors for subsequent items.

  **RC3 (Contributing): No stable `getItemKey` function**
  File: transaction-list.tsx, lines 138-151
  Without getItemKey, the virtualizer uses array indices as keys. When the virtualRows
  array changes (load more, filter), index N might now refer to a different item but
  the virtualizer reuses the cached measurement from the old item at index N. This
  causes incorrect positioning until items scroll into view and get re-measured.

fix: |
  Not applied (diagnose-only mode). Recommended fixes:

  1. Add `gap` prop to virtualizer:
     ```typescript
     const virtualizer = useVirtualizer({
       count: virtualRows.length,
       getScrollElement: () => parentRef.current,
       estimateSize: (index) => { ... },
       gap: 1, // or 2 for visible spacing; eliminates measurement-dependent gaps
       overscan: 10,
     });
     ```
     Then remove `border-b border-border/50` from TransactionRow and use the
     virtualizer's gap for consistent spacing.

  2. Add stable getItemKey:
     ```typescript
     getItemKey: (index) => virtualRows[index].id,
     ```

  3. Fix stale estimateSize by ensuring virtualizer re-creates when expandedId
     changes. The simplest approach: pass expandedId into a key or ensure
     estimateSize is stable and uses a ref for expandedId:
     ```typescript
     const expandedIdRef = useRef(expandedId);
     expandedIdRef.current = expandedId;
     // ...
     estimateSize: (index) => {
       const row = virtualRows[index];
       if (row.type === "header") return 48;
       if (row.type === "transaction" && expandedIdRef.current === row.data.id) return 500;
       return 96;
     },
     ```

verification: N/A (diagnose-only)
files_changed: []
