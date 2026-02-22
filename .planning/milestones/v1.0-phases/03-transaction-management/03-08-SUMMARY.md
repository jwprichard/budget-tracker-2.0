---
phase: 03-transaction-management
plan: 08
subsystem: ui
tags: [react, tanstack-virtual, virtualizer, scroll, hooks]

# Dependency graph
requires:
  - phase: 03-transaction-management
    provides: Transaction list with virtualizer, useScrollDirection hook, filter bar scroll-hide

provides:
  - Stable virtualizer row sizing without cache wipe on expand/collapse
  - Scroll container that persists across all loading/empty states

affects:
  - 03-transaction-management UAT verification

# Tech tracking
tech-stack:
  added: []
  patterns:
    - measureElement + ResizeObserver handles dynamic row size changes — no manual measure() needed
    - Always-render scroll container pattern ensures listeners never go stale across conditional renders

key-files:
  created: []
  modified:
    - app/(authenticated)/transactions/components/transaction-list.tsx

key-decisions:
  - "Removed virtualizer.measure() on expandedId change — measureElement + ResizeObserver already handle automatic remeasure"
  - "parentRef div always rendered unconditionally — TransactionSkeleton moved inside it to preserve scroll listener across loading states"

patterns-established:
  - "Never call virtualizer.measure() manually when measureElement ref is in use — ResizeObserver handles this automatically"
  - "Scroll container div must be always-rendered (outside conditionals) to prevent scroll listener detachment"

requirements-completed: [TXNS-01, TXNS-02]

# Metrics
duration: 8min
completed: 2026-02-19
---

# Phase 3 Plan 8: UAT Gap Closure — Virtualizer Cache Wipe and Scroll Listener Detachment Summary

**Removed counterproductive virtualizer.measure() cache wipe and ensured scroll container always renders so filter bar scroll-hide survives zero-result filter states**

## Performance

- **Duration:** 8 min
- **Started:** 2026-02-19T00:00:00Z
- **Completed:** 2026-02-19T00:08:00Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments
- Deleted the `useEffect(() => { virtualizer.measure(); }, [expandedId])` block that caused full itemSizeCache wipe on every expand/collapse toggle, eliminating visible row gap shifting
- Restructured JSX so the `parentRef` div is always rendered unconditionally — `TransactionSkeleton` now renders inside it rather than replacing the container
- `useScrollDirection` listener in `SearchFilterBar` now retains its scroll element reference across filter changes that produce zero results

## Task Commits

Each task was committed atomically:

1. **Task 1: Remove counterproductive virtualizer.measure() call on expand toggle** - `8b9d079` (fix)
2. **Task 2: Always render scroll container div so useScrollDirection listener survives filter results** - `99af0dd` (fix)

**Plan metadata:** (docs commit pending)

## Files Created/Modified
- `app/(authenticated)/transactions/components/transaction-list.tsx` - Removed virtualizer.measure() useEffect; restructured JSX to always render parentRef div with skeleton inside

## Decisions Made
- Removed virtualizer.measure() rather than just suppressing it — the root cause was cache invalidation, not missing size recalculation
- No changes needed to `src/lib/hooks/use-scroll-direction.ts` — the root cause was the container unmounting, not hook logic

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Both UAT regression bugs fixed: expand/collapse row gaps and filter bar scroll-hide after zero-result filters
- Phase 3 UAT can now proceed with these fixes in place
- TypeScript compiles cleanly with no regressions

---
*Phase: 03-transaction-management*
*Completed: 2026-02-19*
