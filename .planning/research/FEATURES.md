# Features Research: Personal Budget Tracker

**Domain:** Personal finance / budget tracking
**Researched:** 2026-02-17
**Context:** NZ-focused app with Akahu bank integration

## Table Stakes Features

Must have or users abandon the product.

### Transaction Management
**Complexity:** Medium | **Dependencies:** Bank integration, data model

- Auto-import transactions from bank accounts via API (daily sync minimum)
- Support multiple accounts (checking, savings, credit cards) — 8+ accounts
- Handle duplicates gracefully (composite key deduplication)
- Transaction history (minimum 12 months)
- Manual transaction entry for cash/missing imports
- Transaction search and filtering (date, amount, payee, category)

### Categorization System
**Complexity:** Medium-High | **Dependencies:** Transaction management

- Pre-defined category hierarchy (10-15 top-level, 2-3 levels deep)
- Income vs expense separation
- Manual one-click category assignment
- Bulk categorization (select multiple transactions)
- Rules-based auto-categorization (pattern matching on payee/description)
- User-defined rules (if payee contains X → category Y)
- Rule priority system for conflicts

### Account Overview
**Complexity:** Low | **Dependencies:** Bank integration

- Current balance per connected account
- Account type display (checking, savings, credit card)
- Last sync timestamp per account
- Sync status indicators (success, failed, stale)

### Basic Reporting
**Complexity:** Low-Medium | **Dependencies:** Categories, transactions

- Monthly spending breakdown by category (pie/bar chart)
- Month-over-month comparison
- Income vs expense summary

### Security & Data
**Complexity:** Medium | **Dependencies:** None (foundational)

- Encrypted API keys/tokens (never plaintext)
- Data export (CSV/JSON)
- Clear error messages when bank API fails
- Graceful degradation on sync failure

## Differentiators

Competitive advantages that increase retention.

### Smart Categorization (ML-based)
**Complexity:** HIGH | **Dependencies:** Large transaction dataset
- Learn from user's manual categorizations
- Suggest categories with confidence score
- Improve accuracy over time
- **Why:** Most competitors need extensive manual setup. ML that learns creates stickiness

### Net Worth Tracking
**Complexity:** Medium | **Dependencies:** Multiple account types, asset/liability tracking
- Track assets and liabilities
- Net worth calculation and trends over time
- **Why:** Moves beyond budgeting to wealth management. High retention

### Intelligent Insights & Alerts
**Complexity:** Medium-High | **Dependencies:** Transaction history, analytics
- Proactive spending alerts ("You're 2x normal on dining this month")
- Subscription/recurring charge detection
- Unusual transaction flagging
- **Why:** Moves from passive tool to active assistant

### NZ-Specific Optimizations
**Complexity:** Low-Medium | **Dependencies:** Akahu API
- Native support for all NZ banks via Akahu
- NZ tax year reporting (April-March)
- NZ-specific category defaults (Pak'nSave, Countdown, Z Energy, etc.)
- **Why:** Most competitors are US-focused. PocketSmith is NZ but expensive/complex

### Forecasting & Predictions
**Complexity:** High | **Dependencies:** Historical data
- Predict month-end balance
- "If you keep spending at this rate..." scenarios
- Seasonal spending pattern detection
- **Why:** Helps users make decisions. Few apps do this well

### Budget Setting & Tracking
**Complexity:** Medium | **Dependencies:** Categories, transactions
- Set budget amount per category per month
- Visual progress (spent vs budgeted)
- Warning when approaching/exceeding limits
- Copy last month's budget to this month
- **Why:** Connects spending data to financial goals

### Trend Charts
**Complexity:** Medium | **Dependencies:** Transaction history
- Line charts over 3/6/12 months
- Spending by category over time
- Balance history per account
- **Why:** The "big picture" view users can't get from spreadsheets

## Anti-Features

Deliberately NOT building these.

### Investment Portfolio Management
- High complexity, crowded market (Sharesight, InvestNow)
- Distracts from core budgeting. Consider read-only later for net worth

### Bill Pay / Payment Initiation
- Massive liability and regulatory burden
- Bank integration for reading ≠ writing. Users have bank apps

### Credit Score Monitoring
- Requires credit bureau integration (Equifax/Centrix in NZ)
- High cost per user, indirect to budgeting

### Tax Preparation / Filing
- Extremely complex, regulatory risk, different product category
- Can provide export for accountants instead

### Social Features / Sharing
- Finance is private. "Share your budget" creates comparison anxiety
- Low user demand in finance space

### Gamification (Badges, Streaks)
- Trivializes serious financial decisions
- Simple progress bars are enough

### Cryptocurrency Tracking
- Highly volatile, niche, complex (wallet integration, tax)
- Not aligned with responsible budgeting brand

## Feature Dependencies Map

```
Foundation (build first):
├── Auth & secure data storage
├── Akahu API integration + abstraction layer
└── Data models (accounts, transactions, categories)

Core (V1 — stop using spreadsheet):
├── Transaction auto-import ← Akahu integration
├── Manual transaction entry ← Data models
├── Rule-based categorization ← Transactions + categories
├── Transaction list with search/filter ← Transactions
└── Account balances ← Akahu integration

Enhancement (V1.5):
├── Budget setting & tracking ← Categories + transactions
├── Monthly spending breakdown ← Categories + transactions
├── Basic trend charts ← Transaction history
└── Category split support ← Categorization system

Advanced (V2+):
├── Net worth tracking ← Multiple account types
├── Smart categorization (ML) ← Large dataset
├── Forecasting ← Historical data
├── Insights & alerts ← Analytics engine
└── Multi-user support ← New auth model
```

## V1 Scope (Stop Using Spreadsheet)

Based on user's stated goal: "auto-import + categorize = stop using spreadsheet"

1. Akahu bank integration (auto-import 8+ accounts)
2. Transaction list with search/filter
3. Category system with hierarchy
4. Rule-based auto-categorization
5. Manual categorization UI
6. Account balances display
7. Basic monthly spending view

---

**Confidence:** MEDIUM — based on domain knowledge of YNAB, Mint (discontinued 2024), PocketSmith, Actual Budget, and general personal finance app patterns.
