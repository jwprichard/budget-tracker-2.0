# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-23)

**Core value:** Transactions flow in automatically, get intelligently categorized, and the system understands your financial rhythm well enough to tell you what's safe to spend.
**Current focus:** v2.0 Foundational Intelligence Engines

## Current Position

Phase: Not started (defining requirements)
Plan: —
Status: Defining requirements
Last activity: 2026-02-23 — Milestone v2.0 started

## Accumulated Context

### Decisions

All v1.0 decisions logged in PROJECT.md Key Decisions table.
v2.0 decisions:
- System-defined categories (user provides list) with essential/discretionary tagging for internal engine use
- Auto-only recurring detection (no manual user intervention)
- Engines-only scope — no unlock features (Safe-to-Spend, What-If, etc.) this milestone
- Minimal stability state indicator in UI (colored dot)

### Pending Todos

None.

### Verification Notes

- TransactionOverlay: keep isHidden + isTransfer flags (user approved)
- Dedup: use externalId + accountId (user approved, more reliable than composite key)

### Blockers/Concerns

None.

## Session Continuity

Last session: 2026-02-23
Stopped at: Defining v2.0 requirements
Resume: Continue requirements definition → roadmap
