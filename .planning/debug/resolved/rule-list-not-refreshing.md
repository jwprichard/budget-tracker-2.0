---
status: resolved
trigger: "Rule List Not Refreshing After Create"
created: 2026-02-20T00:00:00Z
updated: 2026-02-20T00:00:00Z
---

## Current Focus

hypothesis: confirmed - RuleList uses useState(initialRules) which ignores new props after mount
test: code trace of data flow from server action through re-render to client state
expecting: useState ignores updated initialRules prop on re-render
next_action: write up root cause and fix direction

## Symptoms

expected: After creating a rule via RuleForm, the new rule appears in the RuleList immediately
actual: Rule is persisted to DB but RuleList shows stale data until full page refresh
errors: none (silent staleness)
reproduction: Go to Categories page > Rules tab > Add Rule > fill form > Create. List unchanged.
started: Since initial implementation of rules UI

## Eliminated

(none - root cause found on first hypothesis)

## Evidence

- timestamp: 2026-02-20
  checked: actions.ts createRule server action (lines 212-250)
  found: createRule calls revalidatePath("/categories") after DB insert - server-side revalidation IS present
  implication: Server component will re-fetch data on next request; problem is downstream

- timestamp: 2026-02-20
  checked: page.tsx server component (lines 13-31)
  found: Fetches rules via Prisma and passes as props to CategoriesPage client component
  implication: After revalidation, server component re-renders with fresh data and passes new props

- timestamp: 2026-02-20
  checked: categories-page.tsx (line 48, 76)
  found: Passes rules as `initialRules` prop to RuleList
  implication: Prop name "initialRules" hints at the pattern - used only for initialization

- timestamp: 2026-02-20
  checked: rule-list.tsx (line 53)
  found: `const [rules, setRules] = useState(initialRules)` - useState only uses arg on FIRST mount. When server re-renders with new initialRules prop, the already-mounted RuleList ignores it.
  implication: ROOT CAUSE CONFIRMED. Local state is never updated after mutations (create, update, delete).

- timestamp: 2026-02-20
  checked: rule-form.tsx onClose callback (line 63)
  found: onClose only sets showCreateForm(false) - does NOT add the new rule to local state
  implication: No mechanism exists to propagate the newly created rule into the rules array

- timestamp: 2026-02-20
  checked: rule-item.tsx handleDelete (lines 58-70)
  found: deleteRule action called but no local state update - same stale-state problem for deletes
  implication: Bug affects ALL rule mutations (create, update, delete), not just create

## Resolution

root_cause: |
  RuleList component manages rules in local React state via `useState(initialRules)`.
  React's useState only reads the initial value on first mount -- subsequent prop changes
  are ignored. When server actions (createRule, updateRule, deleteRule) call
  revalidatePath("/categories"), the server component re-fetches and passes new props,
  but the client-side RuleList never picks up the updated initialRules prop.

  Additionally, none of the mutation callbacks (create onClose, delete handler, update onClose)
  update the local `rules` state array after a successful server action.

fix: not yet applied
verification: not yet verified

files_changed: []

---

## Artifacts

| File | Role | Issue |
|------|------|-------|
| `app/(authenticated)/categories/components/rule-list.tsx:53` | Rules state holder | `useState(initialRules)` ignores prop updates after mount |
| `app/(authenticated)/categories/components/rule-form.tsx:63` | Create/edit form | `onClose()` does not propagate new/updated rule to parent state |
| `app/(authenticated)/categories/components/rule-item.tsx:58-70` | Delete handler | `deleteRule()` result not used to remove rule from parent state |
| `app/(authenticated)/categories/actions.ts:235` | Server action | `revalidatePath` works but client state is decoupled |

## Fix Direction (two viable approaches)

### Option A: Sync local state with server props (minimal change)
Add a `useEffect` or `key` prop to reset local state when `initialRules` changes:
```tsx
// In rule-list.tsx - add useEffect to sync
useEffect(() => {
  setRules(initialRules);
}, [initialRules]);
```
Or use a key on the RuleList mount point in categories-page.tsx to force remount.

### Option B: useRouter().refresh() after mutations (Next.js idiomatic)
Call `router.refresh()` after each successful mutation to trigger a full server component
re-render. Combined with Option A's useEffect, this ensures the fresh server data flows
into local state.

### Option C: Callback-based optimistic update (most responsive UX)
Pass an `onRuleCreated` / `onRuleDeleted` callback from RuleList to RuleForm/RuleItem
that optimistically updates the local `rules` array. This avoids a round-trip but requires
maintaining client-side state consistency.

**Recommended:** Option A (useEffect sync) is simplest and covers all mutations. Option B
as a complement ensures revalidation actually triggers a re-render in Next.js App Router.
