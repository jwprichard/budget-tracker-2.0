# Domain Pitfalls: Personal Budget Tracker

**Domain:** Personal finance / budget tracking
**Researched:** 2026-02-17
**Confidence:** MEDIUM

## Critical Pitfalls

Mistakes that cause rewrites or major issues.

### 1. Naive Transaction Duplicate Detection
**What goes wrong:** Transactions duplicated when re-syncing. API provides same transaction multiple times, or pending transactions become posted with different IDs. Leads to incorrect balances and destroyed user trust.

**Prevention:**
- Composite dedup key: date + amount + merchant + account
- Store external API transaction ID separately from internal ID
- Fuzzy matching for pending → posted transitions
- "Possible duplicate" warnings rather than silently dropping
- Test with real transaction history, not synthetic data

**Phase mapping:** Foundation — dedup strategy must be in initial schema

---

### 2. Hardcoding Akahu Logic into Core Domain
**What goes wrong:** Akahu-specific logic spreads throughout codebase. When you need another provider or Akahu changes their API, massive rewrite required.

**Prevention:**
- `IBankingProvider` interface from day one
- All domain logic uses internal models, never Akahu DTOs
- `AkahuAdapter` translates between Akahu and domain models
- Mock implementation for testing (don't need API keys to run tests)
- Configuration-driven provider selection

**Detection:** Import statements referencing Akahu in domain logic files. Can't run tests without API keys.

**Phase mapping:** Phase 1 architecture — retrofitting is extremely painful

---

### 3. JavaScript Float Arithmetic for Money
**What goes wrong:** `0.1 + 0.2 = 0.30000000000000004`. Rounding errors compound across thousands of transactions. Budget totals don't add up. Users see phantom cents.

**Prevention:**
- Store all amounts as integer cents in database
- Use `decimal.js` for all arithmetic
- Use `dinero.js` for money objects with currency
- Never, ever use `Number` type for money calculations
- Test with edge cases: $0.01, large sums, currency conversion

**Phase mapping:** Must be correct from first transaction model — impossible to retrofit

---

### 4. Treating Transactions as Mutable
**What goes wrong:** Allow direct editing of imported transactions. Users can't reconstruct what happened. Reconciliation impossible. Financial data loses integrity.

**Prevention:**
- Imported transactions are immutable raw records
- User modifications create overlay/annotation layer
- Store: original API response, normalized transaction, user customizations separately
- Soft deletes only (hide, don't remove)
- "Reset to original" functionality

**Phase mapping:** Data model must support this from foundation

---

### 5. Static Category Enums
**What goes wrong:** Categories hardcoded in code. Users can't customize, can't split transactions, can't evolve their categorization. 40% ends up in "Other."

**Prevention:**
- Categories as database table, not code enums
- Support hierarchy (parent/child)
- Allow creation, editing, archiving (not deletion if historical data)
- Default seed categories, user can modify
- Architecture supports split transactions later

**Phase mapping:** MVP can use fixed seed data but architecture must be data-driven

---

### 6. Storing Credentials Insecurely
**What goes wrong:** API keys in config files committed to git. Tokens stored in plaintext. Even though Akahu handles bank credentials, your Akahu tokens and DB passwords need protection.

**Prevention:**
- Environment variables for all secrets
- `.env` in `.gitignore` always
- Token refresh flow for Akahu OAuth
- Encrypted storage for tokens in database
- Never commit example files with real-looking secrets

**Phase mapping:** Phase 1 — security architecture must be correct from start

---

## Moderate Pitfalls

### 7. Poor Pending Transaction Handling
Pending transactions posted as final, then posted transaction creates duplicate. Or pending amount differs from final.

**Prevention:** Track transaction state (pending/posted/failed). Match pending to posted when they clear. UI clearly differentiates pending. Don't include pending in hard budget totals.

### 8. Ignoring Account Balance History
Only storing current balance. Can't show balance over time or detect drift.

**Prevention:** Store balance snapshots after each sync. Calculate expected balance from transactions independently. Alert when calculated vs API-reported balance diverges.

### 9. No Transfer Detection
Transfers between own accounts double-count in spending reports. Moving $500 from savings to checking looks like $500 income + $500 expense.

**Prevention:** Auto-detect transfers by matching amounts/dates across accounts. "Mark as transfer" flag. Exclude transfers from spending/income reports. Support linked transaction pairs.

### 10. Brittle Date/Time Handling
Transaction dates without timezone. Displayed wrong when context changes. Month boundary calculations wrong.

**Prevention:** Store all timestamps in UTC. Transaction date separate from timestamp. Timezone-aware display. Test with transactions spanning month boundaries. Budget calculations use NZ timezone.

### 11. No API Rate Limiting Handling
Naive sync hammers Akahu API. Hit rate limits, get throttled or blocked.

**Prevention:** Respect rate limit headers. Exponential backoff on failures. Queue-based sync with controlled concurrency. Sync scheduling to avoid peak times. 8+ accounts means 8+ API calls per sync.

### 12. No Bulk Operations
UI designed for one-transaction-at-a-time. User needs to recategorize 200 transactions and clicks 200 times.

**Prevention:** Design APIs with batch operations in mind. Multi-select in UI. "Apply rule retroactively" feature. Test with realistic volumes (1000+ transactions).

### 13. Overly Rigid Budget Periods
Hardcode monthly budgets. Users paid fortnightly or with irregular income can't use effectively.

**Prevention:** Support multiple period types (weekly, fortnightly, monthly). Custom date ranges. Different periods for different categories.

---

## Akahu-Specific Pitfalls

### 14. Assuming Akahu Transaction ID Stability
Akahu IDs might change during pending → posted transition.

**Prevention:** Never use Akahu ID as primary key. Store separately for API reference. Match by composite characteristics. Handle ID changes gracefully.

### 15. Single OAuth Flow Assumption
Assume one-time Akahu authorization is permanent. Tokens expire, users revoke, connections break.

**Prevention:** Token refresh flow from start. Handle expired/revoked tokens gracefully. Clear UI for re-authorization. Monitor connection health per account.

### 16. Not Handling Webhook Failures
Depend on webhooks for real-time updates. Webhook fails, data stale, user doesn't know.

**Prevention:** Webhooks as optimization, not requirement. Fallback to polling. User-initiated sync always available. Track last successful sync per account.

---

## Phase-Specific Warnings

| Phase | Likely Pitfall | Mitigation |
|-------|---------------|------------|
| Foundation | Hardcoding Akahu everywhere | Banking abstraction from day one |
| Foundation | Float money math | Integer cents + decimal.js |
| Foundation | Mutable transactions | Immutable records + overlay |
| Transaction Import | Naive deduplication | Composite key strategy |
| Transaction Import | No pending handling | Transaction state machine |
| Categorization | Static category enums | Data-driven categories |
| Categorization | Over-engineered ML | Start with simple rules, measure |
| Reporting | Transfers double-counting | Transfer detection logic |
| Budgeting | Monthly-only periods | Multiple period type support |
| Any phase | Secrets in git | Environment variables always |

---

## Testing Blind Spots

Areas commonly under-tested in financial apps:

1. **Volume:** Test with 10,000+ transactions, not 50
2. **Date boundaries:** End of month, year, leap years, timezone shifts
3. **Duplicates:** Same merchant, same amount, same day (legitimate cases)
4. **Currency precision:** Rounding, fractional cents
5. **API failures:** Timeout, partial response, rate limit, invalid data
6. **Long sync:** 8 accounts simultaneously
7. **Data migration:** Schema changes with real financial data

---

**Confidence:** MEDIUM — based on domain expertise in financial application development, banking API integrations (Plaid, Yodlee, Akahu patterns), and common patterns from YNAB, Mint, Actual Budget.
