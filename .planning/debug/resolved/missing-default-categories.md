---
status: resolved
trigger: "User navigates to /categories page. No pre-filled default categories are shown."
created: 2026-02-20T00:00:00Z
updated: 2026-02-20T00:00:00Z
---

## Current Focus

hypothesis: Seed script has never been run; docker CMD only runs `prisma db push` (schema sync) but never `prisma db seed`
test: Checked Dockerfile.dev CMD and docker-compose.yml for seed invocation
expecting: No seed command present
next_action: Add seed invocation to the dev startup flow

## Symptoms

expected: 13 expense + 4 income default categories with emoji icons and colored badges on /categories page
actual: No categories displayed
errors: None (page loads successfully, just empty)
reproduction: Navigate to /categories in the running app
started: Always broken -- seed has never been executed

## Eliminated

- hypothesis: Category model missing isDefault flag or schema issue
  evidence: prisma/schema.prisma line 94 has `isDefault Boolean @default(false)` on Category model. Schema is correct.
  timestamp: 2026-02-20

- hypothesis: Page query filters out default categories
  evidence: app/(authenticated)/categories/page.tsx queries `prisma.category.findMany({ where: { isArchived: false } })` -- no filter on isDefault, would return all non-archived categories including defaults.
  timestamp: 2026-02-20

- hypothesis: Seed script is broken or incomplete
  evidence: prisma/seed.ts correctly defines 13 EXPENSE_CATEGORIES and 4 INCOME_CATEGORIES with emoji icons and hex colors, creates them with `isDefault: true`. Script logic is sound.
  timestamp: 2026-02-20

## Evidence

- timestamp: 2026-02-20
  checked: prisma/seed.ts
  found: Well-formed seed script defining 13 expense + 4 income categories with icons, colors, isDefault=true, sortOrder. Script is complete and correct.
  implication: Data exists in code but has never been inserted into the database.

- timestamp: 2026-02-20
  checked: docker/Dockerfile.dev line 16 (CMD)
  found: CMD is `npx prisma db push --skip-generate && npm run dev` -- only pushes schema, never seeds.
  implication: Container startup creates tables but never populates default data.

- timestamp: 2026-02-20
  checked: docker-compose.yml
  found: No seed command, no init script, no entrypoint override. App service just uses the Dockerfile CMD.
  implication: No mechanism exists to auto-seed on first run.

- timestamp: 2026-02-20
  checked: prisma/migrations/ directory
  found: No migration files exist. Project uses `prisma db push` (prototyping mode) instead of migrations.
  implication: No migration hook to run seed either. Seed must be triggered explicitly or added to startup.

- timestamp: 2026-02-20
  checked: package.json prisma config
  found: `"prisma": { "seed": "tsx prisma/seed.ts" }` is configured, so `npx prisma db seed` would work if invoked.
  implication: Seed infrastructure is ready; it just needs to be called.

## Resolution

root_cause: The Prisma seed script (`prisma/seed.ts`) has never been executed. The Docker dev startup command (`docker/Dockerfile.dev` line 16) only runs `prisma db push --skip-generate && npm run dev`, which creates/syncs the database schema but never invokes `prisma db seed`. The seed script itself is correct and complete -- it defines all 17 default categories with emoji icons, hex colors, and `isDefault: true`. The `package.json` has the seed command configured (`tsx prisma/seed.ts`), but nothing in the startup flow triggers it.

fix: |
  Option A (one-time manual): Run `npx prisma db seed` inside the app container.
  Option B (automated): Update Dockerfile.dev CMD to include seed on startup:
    CMD npx prisma db push --skip-generate && npx prisma db seed && npm run dev
  Note: The seed script clears all data before re-seeding (deleteMany calls), so it is safe to run repeatedly in dev but would be destructive with real data. For production, a conditional seed or migration-based approach would be needed.

verification: After running seed, navigate to /categories and confirm 13 expense + 4 income categories appear with emoji icons and colored badges.

files_changed: []

### Artifacts

| File | Role |
|------|------|
| `prisma/seed.ts` | Seed script -- correct, defines all 17 categories. No changes needed. |
| `docker/Dockerfile.dev` (line 16) | Dev startup CMD -- missing `prisma db seed` invocation. Needs update. |
| `docker-compose.yml` | No seed trigger. Could add command override here instead of Dockerfile. |
| `package.json` | Prisma seed config present (`tsx prisma/seed.ts`). No changes needed. |
| `prisma/schema.prisma` (lines 88-103) | Category model with isDefault flag. Correct. No changes needed. |
| `app/(authenticated)/categories/page.tsx` | Server component query. Correct (fetches all non-archived). No changes needed. |

### Missing Steps

1. **Immediate fix:** Run `npx prisma db seed` inside the running app container (or locally with correct DATABASE_URL).
2. **Permanent fix:** Add seed invocation to `docker/Dockerfile.dev` CMD so default categories are created on every fresh `docker compose up`.
3. **Future consideration:** The seed script uses `deleteMany` before inserting, which is fine for dev but destructive for production. Consider an upsert-based or conditional seed for production use.
