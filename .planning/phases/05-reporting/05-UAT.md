---
status: diagnosed
phase: 05-reporting
source: 05-01-SUMMARY.md, 05-02-SUMMARY.md
started: 2026-02-21T12:00:00Z
updated: 2026-02-21T12:05:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Reports Page Loads
expected: Navigate to /reports. The page loads showing the current month (February 2026) in a month picker with left/right arrows. Below the picker you see three hero stat cards, two chart areas, and a category breakdown list.
result: pass

### 2. Month Picker Navigation
expected: Click the left arrow on the month picker. The month label changes to January 2026 (or previous month) and all data on the page updates. The right arrow should be disabled when viewing the current month.
result: pass

### 3. Hero Stats Display
expected: Three stat cards are visible: (1) Total Spent showing an NZD amount with income as a secondary line, (2) Biggest Category showing a category emoji/name and amount, (3) vs Last Month showing a trend arrow (green for savings, red for increase) with percentage change.
result: pass

### 4. Spending Donut Chart
expected: A donut chart displays with colored slices per category. Each slice uses the category's color from the database (uncategorized shows gray). A center label shows "Total" and the NZD total. A legend beside the chart lists each category with color dot, name, amount, and percentage.
result: pass

### 5. Monthly Trend Area Chart
expected: A teal-colored area chart shows spending over the last 6 months. The Y-axis shows compact NZD amounts. Hovering over the chart shows a tooltip with the full NZD amount for that month.
result: pass

### 6. Category Breakdown List
expected: Below the charts, a list of categories shows each with a color dot, emoji icon, name, NZD amount, and percentage of total spending. Categories are sorted by highest spend first.
result: pass

### 7. Category Expand with Inline Transactions
expected: Click on a category row in the breakdown list. It expands with a smooth animation to show up to 10 recent transactions for that category, each showing date, merchant name, and amount in red.
result: pass

### 8. View All in Transactions Link
expected: Inside an expanded category, a "View all in Transactions" link appears at the bottom. Clicking it navigates to the /transactions page with filters pre-set for that category and date range.
result: issue
reported: "Fail, works for other categories, but not the Uncategorised one."
severity: major

## Summary

total: 8
passed: 7
issues: 1
pending: 0
skipped: 0

## Gaps

- truth: "View all in Transactions link navigates to /transactions with correct filters for any category including Uncategorized"
  status: failed
  reason: "User reported: Fail, works for other categories, but not the Uncategorised one."
  severity: major
  test: 8
  root_cause: "When categoryId is null (uncategorized), the link omits categoryId param entirely, making it indistinguishable from 'no category filter'. URL navigates to /transactions?dateFrom=X&dateTo=Y which shows ALL transactions instead of only uncategorized ones."
  artifacts:
    - path: "app/(authenticated)/reports/components/category-transactions.tsx"
      issue: "Lines 44-47: null categoryId case omits param instead of using sentinel value"
    - path: "src/services/transactions/transaction-query-service.ts"
      issue: "Lines 104-110: no handling for uncategorized filter — only filters when categoryId is truthy string"
  missing:
    - "Use __uncategorized__ sentinel in link URL for null categoryId case"
    - "Add special handling in transaction-query-service to filter overlay is null OR overlay.categoryId is null when sentinel received"
  debug_session: ""
