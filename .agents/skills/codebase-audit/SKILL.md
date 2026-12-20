---
name: codebase-audit
description: >-
  Use this skill when the user asks for a codebase audit, cleanup, refactoring plan,
  or code quality review of Worrywort (frontend, backend, or both). Guides an
  audit-first, phased refactoring workflow with approval before large edits and
  implementation-focused verification.
---

# Worrywort Codebase Audit & Phased Cleanup

Follow this workflow when auditing or cleaning up the Worrywort codebase.

## Phase 0: Audit First (Read-Only, No Edits Yet)

Unless the user asks to jump straight into editing, inspect the codebase first and present recommendations before modifying files:

1. Check file sizes across `backend/app/`, `backend/config/`, `backend/lib/`, and `frontend/src/` (`wc -l`) to spot oversized components or controllers.
2. Review backend patterns:
   - Controller responsibilities (JSON serialization, strong params, ownership scoping via `current_user`).
   - N+1 risks in `includes(...)` vs serializer traversal.
   - Repeated env/credentials lookups across services (prefer `AppSecrets.fetch`).
   - Test coverage in `backend/test/`.
3. Review frontend patterns:
   - Oversized views mixing multiple distinct cards/forms/dialogs.
   - Stateful side effects (`localStorage`, intervals, browser APIs like Push/Notifications) that belong in `src/hooks/`.
   - Duplicated dialogs, badges, or pure helpers (`src/lib/time.ts`, `src/lib/periodSummary.ts`).
   - Missing `catch` blocks on async mutations (`try { ... } finally { ... }` without user-visible error feedback).
   - Pure logic modules missing Vitest coverage.
4. Present findings grouped into **What's Working Well**, **Frontend Recommendations**, **Backend Recommendations**, and a **Proposed Phased Order** so the user can approve what to tackle first.

## Phased Execution (After User Approval)

### Phase 1: Quick Safety & DRY Fixes
- Add `catch` error handling with `getErrorMessage` and user-visible Snackbar/Alert feedback to any silent async handlers.
- Extract duplicated dialogs/helpers into shared components or `src/lib/` utilities.

### Phase 2: Component, Hook, and Rails Decomposition
- **Frontend:** Extract non-trivial browser/timer/subscription side effects into `src/hooks/`. Split large multi-section views into focused subcomponents (`src/components/<feature>/`), using `key={id}` where helpful to reset child state cleanly without `useEffect` resets.
- **Backend:** Keep controllers focused on HTTP orchestration; move non-trivial JSON payloads into `app/serializers/` (`WorrySerializer`) and shared config lookups into `AppSecrets`.

### Phase 3: Implementation-Focused Tests
- **Frontend (`Vitest`):** Test pure business logic (`src/lib/*.test.ts` — time/schedule math, timer store transitions, summary builders, API error/auth handling). Skip brittle DOM-rendering or button-presence tests.
- **Backend (`Minitest`):** Add/update unit tests for serializers, services (stubbing external HTTP cleanly without requiring extra gems), and controller authorization/status codes.

## Verification

- During iteration on a focused change, prefer fast subsets (`npm run test:changed`, `npm test -- <name>`, or `bundle exec rails test test/..._test.rb`).
- Before finishing a phase, run full relevant checks:
  - Frontend changes: `npm test && npm run lint && npm run build`
  - Backend changes: `bundle exec rails test`
