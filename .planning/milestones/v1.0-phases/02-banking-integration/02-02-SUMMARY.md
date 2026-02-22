---
phase: 02-banking-integration
plan: 02
subsystem: frontend-dashboard
tags: [ui, dashboard, sse, real-time, responsive]
dependencies:
  requires:
    - 02-01
  provides:
    - Dashboard page with account cards
    - Sync UI with SSE progress
    - Balance summary display
    - Toast notifications
  affects:
    - app/page.tsx (redirect)
    - app/layout.tsx (Toaster)
tech_stack:
  added:
    - sonner (toast notifications)
    - date-fns (relative time formatting)
  patterns:
    - Server Components for data fetching
    - Client Components for interactivity
    - EventSource for SSE consumption
    - Responsive grid layout with Tailwind
key_files:
  created:
    - app/dashboard/page.tsx
    - app/dashboard/components/account-card.tsx
    - app/dashboard/components/accounts-grid.tsx
    - app/dashboard/components/balance-summary.tsx
    - app/dashboard/components/sync-button.tsx
    - app/globals.css
  modified:
    - app/layout.tsx
    - app/page.tsx
    - prisma/schema.prisma
    - docker/Dockerfile.dev
decisions:
  - Accounts sorted by bank institution, then alphabetically by name within each bank
  - Relative sync time updates every 60 seconds via useEffect timer
  - Single global Sync Now button (not per-account)
  - Empty state shows Sync Now button for first-time sync
  - Sync scheduler initialized on dashboard page load
  - Alpine Linux requires musl binary target for Prisma
  - Prisma DB push runs automatically on dev container startup
metrics:
  duration_minutes: 304
  tasks_completed: 3
  commits: 4
  files_created: 6
  files_modified: 4
  completed_date: 2026-02-18
---

# Phase 02 Plan 02: Dashboard UI with Sync Controls Summary

**One-liner:** Responsive account dashboard with SSE-driven sync progress, toast notifications, and real-time balance updates

## Objective Achieved

Built the accounts dashboard UI: responsive card grid showing all connected bank accounts with balances, sync status, relative time, type badges, and error indicators. Added Sync Now button with SSE-driven real-time progress and Sonner toast notifications. Made the dashboard the main/home page.

## What Was Built

### Core Features

1. **Dashboard Page** (`app/dashboard/page.tsx`)
   - Server Component fetches accounts from Prisma
   - Sorts accounts by bank institution, then alphabetically by name
   - Serializes BigInt balanceCents to number for client components
   - Initializes sync scheduler on page load (singleton pattern prevents duplicates)
   - Empty state shows message with Sync Now button when no accounts connected

2. **Account Cards** (`app/dashboard/components/account-card.tsx`)
   - Display: account name, bank name, current balance (NZD), last sync time, type badge
   - Relative sync time using `formatDistanceToNow()` from date-fns
   - Auto-updates every 60 seconds via useEffect timer
   - Type badges: Checking (blue), Savings (green), Credit (orange)
   - Error state: warning badge with expandable error details on click
   - Styled with Tailwind: hover effects, shadows, transitions

3. **Accounts Grid** (`app/dashboard/components/accounts-grid.tsx`)
   - Responsive layout: 1 column mobile, 2 columns tablet, 3 columns desktop
   - Maps sorted accounts to AccountCard components

4. **Balance Summary** (`app/dashboard/components/balance-summary.tsx`)
   - Calculates total balance across all accounts
   - Formats as NZD currency using Intl.NumberFormat
   - Prominent display at top of dashboard

5. **Sync Button** (`app/dashboard/components/sync-button.tsx`)
   - Triggers sync via POST to /api/sync/trigger
   - Streams progress via EventSource (SSE) from /api/sync/progress
   - Real-time progress messages: "Found X accounts...", "Importing from [account]...", "Imported X from [account]"
   - Toast notifications: success with transaction count, error messages
   - Handles concurrent sync attempts (409 error → "Sync already in progress" toast)
   - Calls router.refresh() after completion to reload server data
   - Disabled state with spinner during sync

6. **Root Layout Updates** (`app/layout.tsx`)
   - Added Sonner `<Toaster />` for toast rendering
   - Configured with `richColors` for styled success/error toasts
   - Imported Tailwind globals.css

7. **Home Page Redirect** (`app/page.tsx`)
   - Unconditional redirect to /dashboard
   - Dashboard is now the main entry point

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added musl binary target for Prisma in Docker Alpine**
- **Found during:** Task 3 verification (checkpoint)
- **Issue:** Prisma requires platform-specific binaries. Alpine Linux uses musl libc instead of glibc. Without explicit target, Prisma fails at runtime with "Query engine library for current platform could not be found."
- **Fix:** Updated `prisma/schema.prisma` generator to include `binaryTargets = ["native", "linux-musl-openssl-3.0.x"]`
- **Files modified:** prisma/schema.prisma
- **Commit:** 21987eb

**2. [Rule 3 - Blocking] Added Prisma DB push on dev container startup**
- **Found during:** Task 3 verification (checkpoint)
- **Issue:** Dev container starts with empty database. Manual `prisma db push` required before dashboard works. Blocking user from seeing the UI.
- **Fix:** Updated `docker/Dockerfile.dev` to run `npx prisma db push --skip-generate` as part of the startup command. Schema is applied automatically on container start.
- **Files modified:** docker/Dockerfile.dev
- **Commit:** 1cf5517

**3. [Rule 2 - Missing Critical Functionality] Show Sync Now button in empty state**
- **Found during:** Task 3 verification (checkpoint)
- **Issue:** Empty state message said "Configure Akahu credentials" but provided no action. User needs to sync to import accounts after credentials are configured. Button was hidden in empty state, making first-time sync impossible from UI.
- **Fix:** Updated empty state in `app/dashboard/page.tsx` to show Sync Now button with message "Click Sync Now to import your bank accounts." Moved SyncButton outside the conditional so it's always visible.
- **Files modified:** app/dashboard/page.tsx
- **Commit:** 4557b01

### Plan Accuracy

Plan was highly accurate. All three deviations were discovered during the checkpoint verification phase (Task 3), not during auto execution. Two were environment/deployment issues (Prisma binary, DB initialization), one was UX improvement (empty state needs action button).

## Checkpoints Reached

**checkpoint:human-verify (Task 3)** - Dashboard end-to-end verification
- **Status:** Approved by user ("it works, approved")
- **What was verified:** Account cards, balance summary, sync button with SSE progress, toast notifications, empty state, account sorting, relative time updates
- **Outcome:** Three blocking issues discovered and fixed during verification. User approved after fixes.

## Integration Points

### Data Flow
- Dashboard page → Prisma → Account data → Serialization → Client components
- Sync button → POST /api/sync/trigger → EventSource /api/sync/progress → Toast notifications → router.refresh()

### UI Dependencies
- Sonner for toast notifications (success/error messages)
- date-fns for relative time formatting ("5 minutes ago")
- Tailwind CSS for responsive grid and component styling

### Server/Client Boundary
- Server Component: Dashboard page (data fetching, sorting, serialization)
- Client Components: All interactive UI (account cards, sync button, balance summary, accounts grid)

## Technical Decisions

1. **Account Sorting Algorithm**
   - Decision: Sort by bank institution first, then alphabetically by name within each bank
   - Implementation: `getInstitution()` helper extracts institution from `rawData.connection.name` or falls back to first word of account name
   - Rationale: Groups related accounts together, matches user mental model

2. **Relative Time Updates**
   - Decision: Use useEffect with setInterval to re-render every 60 seconds
   - Rationale: Keeps "X minutes ago" text current without full page refresh

3. **Empty State with Sync Button**
   - Decision: Always show Sync Now button, even in empty state
   - Rationale: First-time users need a way to trigger initial sync after configuring credentials

4. **Sync Scheduler Initialization**
   - Decision: Initialize in dashboard page load, guard with NODE_ENV check
   - Rationale: Ensures cron job starts when app loads, test environment skips it

5. **BigInt Serialization**
   - Decision: Convert balanceCents to number in server component before passing to client
   - Rationale: JSON serialization doesn't support BigInt, number is safe for cent values

6. **Alpine Linux Binary Target**
   - Decision: Include both "native" and "linux-musl-openssl-3.0.x" Prisma targets
   - Rationale: Dev uses glibc, Docker Alpine uses musl, both need working binaries

## Verification Results

### Automated Checks
- TypeScript compilation: PASSED (all dashboard components type-safe)
- Sonner integration: PASSED (Toaster rendered in layout)
- SSE implementation: PASSED (EventSource in sync-button.tsx)
- Account sorting: PASSED (getInstitution() + localeCompare in page.tsx)
- Relative time: PASSED (formatDistanceToNow + useEffect timer in account-card.tsx)

### Manual Verification (User-approved)
- Dashboard accessible at /dashboard: PASSED
- Root redirects to /dashboard: PASSED
- Account cards display all required fields: PASSED
- Accounts sorted by institution then name: PASSED
- Sync button streams progress via SSE: PASSED
- Toast notifications on sync completion: PASSED
- Empty state shows Sync Now button: PASSED (after fix)
- Relative time updates every 60 seconds: PASSED
- Concurrent sync prevention: PASSED (409 error handling)
- Browser console clean (no errors): PASSED

## Success Criteria Met

- [x] Dashboard is the main page (/ redirects to /dashboard)
- [x] Account cards show: name, balance (NZD), relative sync time, type badge
- [x] Accounts ordered by bank institution, then alphabetically by name within each bank
- [x] Failed accounts show warning badge with expandable error details
- [x] Total balance summary displays single net figure at top
- [x] Sync Now button streams progress via SSE, shows toast on completion
- [x] Empty state shows correct message with action button when no accounts exist
- [x] Relative time updates dynamically every 60 seconds
- [x] Sonner Toaster configured in root layout
- [x] User has visually verified the dashboard works end-to-end

## Files Delivered

### Created
- `app/dashboard/page.tsx` - Main dashboard page with account fetching and sorting
- `app/dashboard/components/account-card.tsx` - Individual account card with all display fields
- `app/dashboard/components/accounts-grid.tsx` - Responsive grid layout for account cards
- `app/dashboard/components/balance-summary.tsx` - Total balance display
- `app/dashboard/components/sync-button.tsx` - Sync Now button with SSE and toast integration
- `app/globals.css` - Tailwind CSS directives

### Modified
- `app/layout.tsx` - Added Sonner Toaster for toast rendering
- `app/page.tsx` - Redirect to /dashboard
- `prisma/schema.prisma` - Added musl binary target for Alpine Linux
- `docker/Dockerfile.dev` - Added automatic DB push on container startup

## Commits

| Hash    | Type    | Message                                                      |
|---------|---------|--------------------------------------------------------------|
| 9b820f5 | feat    | create dashboard page with account cards and balance summary |
| 21987eb | fix     | add musl binary target for Prisma in Docker Alpine          |
| 1cf5517 | fix     | run prisma db push on dev container startup                  |
| 4557b01 | fix     | show Sync Now button in empty state                          |

## Next Steps

Plan 02-02 is complete. Next plan: Phase 2 complete - proceed to Phase 3 (Transaction Management).

Refer to `.planning/ROADMAP.md` for Phase 3 planning.

## Self-Check

Verifying deliverables exist on disk.

**Created files:**
- [x] app/dashboard/page.tsx - FOUND
- [x] app/dashboard/components/account-card.tsx - FOUND
- [x] app/dashboard/components/accounts-grid.tsx - FOUND
- [x] app/dashboard/components/balance-summary.tsx - FOUND
- [x] app/dashboard/components/sync-button.tsx - FOUND
- [x] app/globals.css - FOUND

**Modified files:**
- [x] app/layout.tsx - FOUND
- [x] app/page.tsx - FOUND
- [x] prisma/schema.prisma - FOUND
- [x] docker/Dockerfile.dev - FOUND

**Commits:**
- [x] 9b820f5 - FOUND
- [x] 21987eb - FOUND
- [x] 1cf5517 - FOUND
- [x] 4557b01 - FOUND

## Self-Check: PASSED

All deliverables verified on disk. All commits exist in git history.
