---
status: diagnosed
trigger: "When scrolling down, the search/filter bar hides (slides up), but the summary bar doesn't move up to fill the space, leaving a big blank gap."
symptoms_prefilled: true
goal: find_root_cause_only
created: 2026-02-18T00:00:00Z
updated: 2026-02-19T00:00:00Z
---

## Current Focus

hypothesis: SearchFilterBar uses transform-only hide which doesn't collapse layout space
test: examine CSS classes on SearchFilterBar and layout structure
expecting: transform: translateY(-100%) keeps element in flow, SummaryBar can't move up
next_action: return diagnosis

## Symptoms

expected: When scrolling down, the search/filter bar hides AND the summary bar moves up to fill the vacated space
actual: Search/filter bar slides up visually, but its layout space remains, leaving a blank gap above the summary bar
errors: None
reproduction: Scroll down in the transactions list
started: Since scroll-hide was implemented

## Eliminated

- hypothesis: useScrollDirection listens to wrong element (window vs container)
  evidence: Hook was already updated to accept scrollContainerRef; SearchFilterBar passes parentRef through scrollContainerRef prop (transaction-list.tsx line 267, search-filter-bar.tsx line 23)
  timestamp: 2026-02-19T00:00:00Z

## Evidence

- timestamp: 2026-02-19T00:00:00Z
  checked: search-filter-bar.tsx lines 29-32
  found: Hide mechanism uses `cn("transition-transform duration-300", isVisible ? "translate-y-0" : "-translate-y-full")` -- this is a CSS transform-only approach
  implication: CSS transform does NOT affect layout. The element's box stays in the document flow at full size. Only the visual rendering shifts.

- timestamp: 2026-02-19T00:00:00Z
  checked: transaction-list.tsx lines 265-328 (render output)
  found: Layout is a flex column: SearchFilterBar -> SummaryBar -> pinnedDate -> scrollable div. SearchFilterBar has no height animation, no overflow:hidden wrapper, no negative margin trick.
  implication: When SearchFilterBar transforms up, its flex item space remains. SummaryBar stays at its original position below the invisible gap.

- timestamp: 2026-02-19T00:00:00Z
  checked: summary-bar.tsx line 24
  found: SummaryBar has `sticky top-0 z-10` but is positioned in normal flow after SearchFilterBar
  implication: SummaryBar's position is determined by flex layout, and sticky top-0 only applies within its scroll container. Since SummaryBar is outside the overflow-auto div (parentRef), sticky has no scrollable ancestor and acts like relative positioning.

- timestamp: 2026-02-19T00:00:00Z
  checked: Layout hierarchy
  found: The outer div is `flex flex-col h-full`. SearchFilterBar and SummaryBar are flex children ABOVE the scrollable container. They are NOT inside the scrollable area.
  implication: These elements are in a non-scrolling flex context. Sticky positioning is irrelevant here. The only way to collapse the gap is to actually remove the SearchFilterBar from flow or animate its height.

## Resolution

root_cause: |
  SearchFilterBar (search-filter-bar.tsx:29-32) uses `transform: translateY(-100%)` via Tailwind's `-translate-y-full` class to hide on scroll down. CSS transforms are purely visual -- they do NOT collapse the element's layout box. The element continues to occupy its full height in the flex column layout (transaction-list.tsx:266-267).

  Since SummaryBar (transaction-list.tsx:268-272) is the next flex sibling, it stays positioned below the SearchFilterBar's unchanged layout box, creating a visible blank gap where the SearchFilterBar used to render.

  Additionally, both SearchFilterBar and SummaryBar have `sticky top-0` but are outside the scrollable container (parentRef at line 278-281). Sticky positioning requires a scrollable ancestor to work. Since these elements are flex children of a non-scrolling `flex-col h-full` div, `sticky` behaves like `relative` and has no effect.

fix: |
  Two approaches:

  **Approach A (Recommended): Animate height/margin to collapse layout space**
  Wrap SearchFilterBar content in a container that transitions both `max-height` and `opacity`. When hidden:
  - Set `max-height: 0` + `overflow: hidden` (collapses layout space)
  - Set `opacity: 0` (visual fade)
  - Keep `transition` on both properties
  This way the flex layout recalculates and SummaryBar slides up naturally.

  **Approach B: Use negative margin**
  When hidden, apply `margin-top: -<bar-height>` to SearchFilterBar. This pulls subsequent siblings up. Requires knowing the bar height (could use a ref + ResizeObserver, or a fixed value if height is predictable).

  **Approach C: Move both bars inside the scroll container**
  Restructure so SearchFilterBar and SummaryBar are inside the virtualized scroll container. Then sticky positioning works as intended and the scroll-aware hiding becomes native scroll behavior. However, this conflicts with the virtualization setup.

  For Approach A, the changes would be in search-filter-bar.tsx:
  - Replace `transition-transform -translate-y-full` with `max-h-0 overflow-hidden opacity-0`
  - Replace `translate-y-0` with `max-h-[200px] opacity-100` (use a generous max-height)
  - Add `transition-all duration-300` for smooth animation

verification: N/A (diagnosis only)
files_changed:
  - app/(authenticated)/transactions/components/search-filter-bar.tsx (lines 29-32): Uses transform-only hide that doesn't collapse layout
  - app/(authenticated)/transactions/components/transaction-list.tsx (lines 265-281): Layout structure places SearchFilterBar and SummaryBar outside scroll container as flex siblings
  - app/(authenticated)/transactions/components/summary-bar.tsx (line 24): Has sticky top-0 but no scrollable ancestor, so sticky is inert
