# Requirements: Budget Tracker

**Defined:** 2026-02-17
**Core Value:** Transactions flow in automatically from all bank accounts and get categorized without manual data entry.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Banking Integration

- [x] **BANK-01**: App connects to Akahu via single-app mode (app token + user token from environment config)
- [x] **BANK-02**: App auto-imports transactions from all connected accounts on a schedule
- [x] **BANK-03**: User can view current balance for each connected account
- [x] **BANK-04**: User can see sync status and last sync time per account
- [x] **BANK-05**: User can manually trigger a sync for any account

### Transaction Management

- [x] **TXNS-01**: User can view a list of all transactions across accounts
- [x] **TXNS-02**: User can search transactions by merchant name, amount, or date range
- [x] **TXNS-03**: User can filter transactions by account, category, or date range
- ~~**TXNS-04**: User can manually add a transaction~~ *(Removed — all transactions from bank sync)*
- [x] **TXNS-05**: User can edit notes on a transaction
- [x] **TXNS-06**: App deduplicates transactions during import (no double-counting)
- [x] **TXNS-07**: App detects transfers between user's own accounts and excludes from spending

### Categorization

- [x] **CATG-01**: App provides default category hierarchy (income/expense, 10-15 top-level)
- [x] **CATG-02**: User can manually assign a category to any transaction
- [x] **CATG-03**: User can create, edit, and archive custom categories
- [x] **CATG-04**: User can define categorization rules (if merchant contains X, assign category Y)
- [x] **CATG-05**: Rules auto-categorize new transactions in priority order
- [x] **CATG-06**: User can reorder rule priority

### Reporting

- [x] **REPT-01**: User can view monthly spending breakdown by category
- [x] **REPT-02**: User can compare spending between current and previous month

### Foundation

- [x] **FNDN-01**: App runs locally via Docker Compose (one command to start)
- [x] **FNDN-02**: All money stored as integer cents with decimal.js arithmetic
- [x] **FNDN-03**: Banking API abstraction layer (Akahu adapter, extensible interface)
- [x] **FNDN-04**: Single-user authentication (simple login, extensible to multi-user)
- [x] **FNDN-05**: Transactions stored as immutable records with user overlay for modifications

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Banking

- **BANK-V2-01**: Akahu OAuth flow for multi-user account connection
- **BANK-V2-02**: Webhook-based real-time transaction updates

### Categorization

- **CATG-V2-01**: "Remember this" auto-creates rule from manual categorization
- **CATG-V2-02**: ML-based smart category suggestions with confidence scores
- **CATG-V2-03**: Transaction split across multiple categories

### Reporting & Analytics

- **REPT-V2-01**: Trend charts showing spending over time (3/6/12 months)
- **REPT-V2-02**: Net worth tracking across all accounts over time
- **REPT-V2-03**: Budget limits per category with progress bars and alerts
- **REPT-V2-04**: Spending forecasting and predictions

### Multi-User

- **USER-V2-01**: Multi-user registration and authentication
- **USER-V2-02**: Per-user account connections and data isolation

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Investment portfolio management | High complexity, crowded market (Sharesight, InvestNow) |
| Bill pay / payment initiation | Massive liability, regulatory burden, different product |
| Credit score monitoring | Requires credit bureau integration, high cost |
| Tax preparation / filing | Extremely complex, different product category |
| Social features / sharing | Finance is private, low demand |
| Gamification | Trivializes financial decisions |
| Cryptocurrency tracking | Niche, complex, not aligned with core value |
| Mobile app | Web-first, accessible from any device |
| Cloud deployment | Local → self-hosted first |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FNDN-01 | Phase 1 | Complete |
| FNDN-02 | Phase 1 | Complete |
| FNDN-03 | Phase 1 | Complete |
| FNDN-04 | Phase 1 | Complete |
| FNDN-05 | Phase 1 | Complete |
| BANK-01 | Phase 2 | Complete |
| BANK-02 | Phase 2 | Complete |
| BANK-03 | Phase 2 | Complete |
| BANK-04 | Phase 2 | Complete |
| BANK-05 | Phase 2 | Complete |
| TXNS-01 | Phase 3 | Complete |
| TXNS-02 | Phase 3 | Complete |
| TXNS-03 | Phase 3 | Complete |
| TXNS-04 | — | Removed |
| TXNS-05 | Phase 3 | Complete |
| TXNS-06 | Phase 3 | Complete |
| TXNS-07 | Phase 3 | Complete |
| CATG-01 | Phase 4 | Complete |
| CATG-02 | Phase 4 | Complete |
| CATG-03 | Phase 4 | Complete |
| CATG-04 | Phase 4 | Complete |
| CATG-05 | Phase 4 | Complete |
| CATG-06 | Phase 4 | Complete |
| REPT-01 | Phase 5 | Complete |
| REPT-02 | Phase 5 | Complete |

**Coverage:**
- v1 requirements: 24 total (TXNS-04 removed)
- Satisfied: 24
- Phase 6 (Tech Debt Cleanup): No new requirements — addresses integration gaps only

**Deferred to v2:**
- Akahu pagination for large initial syncs (tech debt from Phase 2)

---
*Requirements defined: 2026-02-17*
*Last updated: 2026-02-22 after gap closure planning*
