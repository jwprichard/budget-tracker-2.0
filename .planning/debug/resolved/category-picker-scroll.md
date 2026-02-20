---
status: resolved
trigger: "CategoryPicker dropdown appears as pill, can't scroll through categories"
created: 2026-02-20T00:00:00Z
updated: 2026-02-20T00:00:00Z
---

## Root Cause

The CategoryPicker dropdown is clipped by the virtualized transaction list's scroll container. Two compounding issues:

1. **`contain: strict` on the scroll container** (`transaction-list.tsx` line 296) creates a new containing block and clips all overflow. This is functionally equivalent to `overflow: hidden` plus size/layout/paint containment. Any absolutely-positioned child (like the dropdown) that extends beyond the container's bounds is invisible.

2. **`position: absolute` on the dropdown** (`category-picker.tsx` line 91) positions it relative to its nearest positioned ancestor (the `relative inline-block` wrapper). Because it never escapes the containment boundary, the dropdown is clipped when it extends below the visible area of the virtual row or scroll container.

3. **Virtual row sizing** (`transaction-list.tsx` line 159) estimates expanded rows at 500px. The CategoryPicker dropdown (`max-h-80` = 320px) can easily extend beyond the measured row boundary, and `contain: strict` ensures it gets cut off.

The "pill" appearance for Uncategorized is intentional styling (`rounded-full text-xs` on the trigger button). The real bug is that clicking it produces a dropdown that is clipped/invisible.

## Artifacts

| File | Role |
|------|------|
| `app/(authenticated)/categories/components/category-picker.tsx` | The picker component -- dropdown uses `position: absolute` (line 91) |
| `app/(authenticated)/transactions/components/transaction-list.tsx` | Virtualizer scroll container with `contain: strict` and `overflow-auto` (lines 294-296) |
| `app/(authenticated)/transactions/components/transaction-row.tsx` | Expanded view that embeds CategoryPicker (line 339) |
| `app/(authenticated)/layout.tsx` | Outer layout with `overflow-y-auto` on main (line 22) |

## Evidence

- **category-picker.tsx line 91:** Dropdown panel is `absolute top-full left-0 mt-1 w-64 ... z-40` -- positioned absolutely, never escapes containment.
- **transaction-list.tsx line 296:** Scroll container has `style={{ contain: "strict" }}` -- this clips all overflow including absolutely-positioned descendants.
- **transaction-list.tsx line 295:** Scroll container also has `overflow-auto` class -- double overflow clipping.
- **transaction-list.tsx line 317-319:** Each virtual row uses `position: absolute` with `transform: translateY(...)` -- standard virtualization but adds another layer where overflow is constrained.
- **category-picker.tsx line 105:** Inner scrollable list has `max-h-80 overflow-y-auto` -- this is fine in isolation but moot if the entire dropdown is clipped.

## Missing Steps (Fix Direction)

1. **Change dropdown to `position: fixed`** instead of `position: absolute`. This escapes all containing blocks and containment contexts. The dropdown position must be calculated manually using the trigger button's `getBoundingClientRect()`.

2. **Use a portal** (`ReactDOM.createPortal`) to render the dropdown outside the virtualized list DOM entirely, appending it to `document.body`. This is the most robust solution and avoids all overflow/containment clipping.

3. **Alternatively, use a headless UI library** (Radix `Popover`, Headless UI `Listbox`) that handles portal-based positioning out of the box.

4. **If using `position: fixed` or portal:** Must handle scroll events to reposition or close the dropdown when the scroll container moves, so the dropdown doesn't float detached from its trigger.

5. **Consider removing `contain: strict`** from the scroll container if it is not strictly needed for performance. Changing to `contain: layout paint` (without `size` containment) may allow overflow to escape while retaining most performance benefits. However, this may not fully solve the issue since `overflow-auto` on the same element still clips.

**Recommended approach:** Portal-based rendering (option 2 or 3) is the cleanest fix. It completely sidesteps the containment/overflow chain without modifying the virtualizer's performance optimizations.
