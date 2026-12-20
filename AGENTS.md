# Worrywort — Project Context & Agent Guidelines

Worrywort is a Cognitive Behavioral Therapy (CBT) companion app built around the **Postpone Your Worry** (Worry Period) technique for Generalized Anxiety Disorder (GAD), deployed on Railway from a public GitHub repository.

## Repository Structure

- `backend/` — **Rails 8.1 API** + PostgreSQL
  - Auth: Bearer tokens (`Session.digest` SHA-256) scoped via `ApplicationController#current_user`.
  - Serialization: Complex models use `app/serializers/` (e.g., `WorrySerializer`).
  - Secrets & config: Read via `AppSecrets.fetch("ENV_KEY", :credentials, :key)` — supports `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), and `VAPID_*` push keys.
  - Background reminders: `WorryPushService` + `WorryNotificationScheduler` (with `rake notifications:send_worry_reminders` fallback).
- `frontend/` — **Next.js 16.5 (App Router, Cache Components enabled)** + React 19 + **MUI v9 (`@mui/material`)** + **Vitest**
  - Maroon/white Material UI theme (`src/theme/theme.ts`, primary `#7A1C33`, `shape.borderRadius: 16`).
  - State & transport: `WorryProvider.tsx`, `src/lib/api.ts`, `src/lib/time.ts`, `src/lib/timerStore.ts`, `src/lib/periodSummary.ts`.
  - Custom hooks: `src/hooks/` (e.g., `useWorryPeriodTimer`, `usePushNotifications`).
  - Dynamic routes under `cacheComponents: true` (like `/worries/[id]`) must keep a `<Suspense>` boundary around client hooks (`useParams`, `usePathname`).

## Code & UX Conventions

- **CBT terminology:** Prefer **"Resolve Worry"** / **"Resolved"** / **"Reworry"** over "Complete" / "Completed" for worries (keep `"completed"` only as the internal API/DB status value and for the session timer ending).
- **MUI v9 conventions:**
  - Put layout/typography props (`alignItems`, `justifyContent`, `flexWrap`, `fontWeight`, `gap`) inside `sx={{ ... }}` rather than direct component props on `Stack` or `Typography`.
  - Use explicit pixel `borderRadius` strings (e.g., `"12px"`) on cards/rows since `theme.shape.borderRadius` is `16`.
  - Use `slotProps` (`input`, `htmlInput`, `inputLabel`) instead of deprecated `InputProps`/`inputProps`.
  - Avoid browser-native `<input type="date">`; use `DatePickerField` (`src/components/DatePickerField.tsx`).
- **React 19 ESLint (`react-hooks/set-state-in-effect`):** Do not call `setState` synchronously inside `useEffect`; prefer keying child components (`key={worry.id}`) or updating via callbacks/external stores (`useSyncExternalStore`).
- **Error handling:** Async UI mutations should catch errors and surface readable messages via `getErrorMessage(...)` rather than failing silently.
- **Testing philosophy:** Write high-signal **implementation/logic tests** (`src/lib/*.test.ts` on Vitest; model/serializer/controller tests on Rails). Avoid brittle DOM-layout or button-presence UI tests.
- **Public repository safety:** Never commit API keys, database credentials, VAPID keys, personal emails, or real names in code, examples, placeholders, or docs.

## Verification Commands

Run inside `backend/` or `frontend/` (using `zsh -lic` if `rbenv`/`nvm` are needed):

- **Backend tests:** `bundle exec rails test`
- **Frontend unit tests:**
  - All logic tests: `npm test`
  - Only tests affected by uncommitted git changes: `npm run test:changed`
  - Targeted subset: `npm test -- <pattern>` or `npx vitest related <file>`
- **Frontend lint & build:** `npm run lint && npm run build`

## Product Context & Future AI Roadmap

- Current AI feature: `WorryBreakdownService` generates editable, optional sub-worry suggestions via Gemini structured JSON outputs (`POST /api/worries/:id/suggest_sub_worries`).
- Planned future direction: Extend worries (`action_type`: `checkbox | message | calendar_event`) so capturing or reviewing actionable worries can suggest concrete drafts (e.g., drafting a text message or scheduling a Google Calendar event) that the user reviews and approves with one tap.
