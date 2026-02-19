---
status: resolved
trigger: "Pinned date header doesn't update accurately as you scroll - lags several date groups behind"
created: 2026-02-19T00:00:00Z
updated: 2026-02-19T00:00:00Z
---

## Current Focus

hypothesis: CONFIRMED - visibleItems[0] includes overscan items, so first "visible" index is ~10 rows above actual viewport
test: Code inspection of scroll handler vs virtualizer overscan config
expecting: overscan offset causes backward scan to find stale header
next_action: Document root cause and fix recommendation

## Symptoms

expected: Pinned date header updates to show the date group currently at the top of the visible scroll area
actual: Header lags behind by several date groups (e.g., scrolled past the 14th but header shows date from the 11th)
errors: None (visual bug)
reproduction: Scroll through transaction list with multiple date groups
started: Since pinned header was implemented (feat 03-05)

## Eliminated

(none needed - root cause found on first hypothesis)

## Evidence

- timestamp: 2026-02-19T00:00:00Z
  checked: transaction-list.tsx lines 172-211, scroll handler for pinned date
  found: |
    The scroll handler uses `virtualizer.getVirtualItems()` and takes `visibleItems[0].index`
    as the "first visible item". However, getVirtualItems() returns ALL rendered items including
    overscan items. With `overscan: 10` (line 150), the first item in the array is approximately
    10 rows ABOVE the actual viewport top.
  implication: |
    The backward scan from visibleItems[0].index finds a date header that is ~10 rows above
    the actual scroll position. This is why the pinned header lags behind by several date groups.

- timestamp: 2026-02-19T00:00:00Z
  checked: virtualizer config (lines 138-151)
  found: overscan is set to 10, estimateSize gives headers 48px and transactions 96px
  implication: 10 overscan items = ~960px above viewport, easily spanning multiple date groups

## Resolution

root_cause: |
  In transaction-list.tsx line 185, `visibleItems[0].index` uses the first item from
  getVirtualItems() which includes overscan buffer items. With overscan: 10, the "first"
  item is ~10 rows above the actual viewport edge. The backward scan from this index
  finds a date header several groups behind the one actually visible to the user.

fix: |
  Replace the naive visibleItems[0].index approach with a scroll-offset-aware calculation.
  Use the scroll container's scrollTop to find the first item whose `start` position is
  >= scrollTop, then scan backward from THAT index to find the correct date header.

  Recommended implementation:
  ```typescript
  const handleScroll = () => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      const scrollTop = element.scrollTop;
      const visibleItems = virtualizer.getVirtualItems();

      // Find first item actually in viewport (not overscan)
      let firstActuallyVisible = visibleItems[0];
      for (const item of visibleItems) {
        if (item.start >= scrollTop) {
          firstActuallyVisible = item;
          break;
        }
      }

      // Scan backward from the actually visible item to find nearest header
      for (let i = firstActuallyVisible.index; i >= 0; i--) {
        const row = virtualRows[i];
        if (row.type === "header") {
          setPinnedDate(row.date);
          break;
        }
      }

      rafId = null;
    });
  };
  ```

verification: N/A (diagnosis only)
files_changed: []
