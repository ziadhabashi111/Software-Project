# AGENTS.md: Travel Planning and Booking Platform

Instructions for AI coding agents (Claude Code, Copilot, Codex, etc.) and for humans reviewing their output.

## Project
- Backend: NestJS + Mongoose in `backend/` (feature modules)
- Frontend: Next.js App Router, React, TypeScript in `frontend/`
- Database: MongoDB Atlas (one shared database)
- API docs: Swagger UI at `/api/docs` (Milestone 1 is evaluated through it)
- Payments: Stripe test mode | Exchange rates: FXRatesAPI (backend only)
- Requirements: `docs/requirements/` (official Excel sheet is authoritative) and `specs/travel-platform.md`
- Team plan and ownership: `PROJECT_BREAKDOWN.md`

## Architecture
1. Preserve MVC / separation of concerns.
2. Controllers handle HTTP only; services hold business and database logic.
3. Mongoose schemas define persistence; DTOs (`class-validator`) validate input.
4. The frontend talks to the REST API only; never to MongoDB.
5. Organize backend code in feature modules: auth, users, admin, airlines/flights, flight-bookings, hotels, hotel-bookings, payments, itineraries, blog, notifications, uploads.
6. Do not add out-of-scope features. Optional bonus features come only after mandatory ones.

## Hard rules (graded)
- Backend validation and authorization are mandatory. Frontend checks never replace them.
- Enforce role and ownership checks on every protected endpoint (users never see others' bookings/itineraries; moderators manage only their own provider).
- Auth tokens only in secure httpOnly cookies. Never localStorage/sessionStorage.
- Inventory must be concurrency-safe: flight holds cannot oversell; hotel bookings cannot overlap; multi-room hotel bookings are all-or-nothing.
- A booking is Confirmed only after backend-verified payment (Stripe test mode). Never store raw card data.
- API keys and secrets only in `.env`. Never read, edit, print or commit `.env`, tokens, API keys or connection strings.
- Reference requirement IDs (e.g. `FLT-22`, `HTL-16`, `PAY-01`) in branches, commits, PRs and Swagger.
- Seed data must use the official reference datasets (countries, cities, airports with IANA time zones, attractions) so IDs match the evaluation.

## Quality
- No `any` unless unavoidable and justified.
- Add or update meaningful tests (especially concurrency, refunds, ownership).
- Do not add unnecessary packages.
- Consistent error responses; meaningful loading, error and empty states in the UI.
- Justify Next.js rendering choices (ISR for published posts/public itineraries, dynamic SSR for search/dashboards/bookings, client components for likes/comments).

## Frontend (Milestone 2)
Full rules: `docs/frontend-architecture.md`. Ownership, dates and priorities: `docs/milestone-2-plan.md` (it overrides `PROJECT_BREAKDOWN.md` and `docs/issues.md` where they differ).
- Work only in your own route folder and `components/<module>/`. `components/ui/` and `lib/` belong to the shell (Habashi): use them, do not fork or restyle them.
- Call the backend only through `lib/api.ts` (browser) and `lib/api.server.ts` (server components, GET only). No direct `fetch` in components, no second wrapper, no route handlers under `app/api/`.
- Session refresh happens in one place inside `api()`. Never call `/auth/refresh` yourself, and never from the server (a second refresh revokes the session).
- Rendering follows the table in the architecture doc. Do not put `'use client'` at the top of a `page.tsx`; an ISR page never reads cookies. State the strategy and the reason in the PR.
- Check every request and response in Swagger before typing it. Branch on the error `code`, never on message text; show `errors[]` next to the fields.
- Loading, error and empty are three separate states. Every mutation shows success or failure. Confirm before destructive actions. Paginate, sort and filter on the server.
- Design tokens only: no raw hex, no arbitrary Tailwind values. One formatter set in `lib/format.ts` for money, dates, airport-local times and status labels.
- No new packages beyond Tailwind (Habashi) and the two Stripe packages (Ziad). No frontend test runner: verify with lint, `tsc`, `node scripts/check-rules.mjs`, `npm run build` and a manual walkthrough as each role at phone width.
- The backend is frozen: do not change an existing endpoint to suit a page. Real bugs go in a separate `fix/` PR agreed with the module owner; the only new backend work is the three bonus backends in the plan.

## Commands (once scaffolded)
Backend:
```bash
cd backend
npm run start:dev
npm test
npm run lint
npm run seed
```
Frontend:
```bash
cd frontend
npm run dev
npm run lint
npx tsc --noEmit
node scripts/check-rules.mjs
npm run build
```

## Git workflow
- Two long-lived branches: `develop` (integration: where everyone's work is pushed and checked together) and `main` (only verified, working code).
- **Always create a branch for every change. Never commit or push straight to `develop` or `main`.**
- Branches from latest `develop`: `feature/<REQ-ID>-<description>`, `fix/<REQ-ID>-<description>`, `refactor/<description>`, `docs/<description>`.
- **Pull the latest `develop` into your branch (`git pull origin develop`) before pushing your changes**, then re-run tests and lint.
- **Never merge with conflicts.** Resolve every conflict on your own branch first, re-test, and only then open or merge the PR. Never delete a teammate's work to resolve one; ask the team leader if unsure.
- Conventional Commits: `feat(flights): add round-trip search`. Never `update`, `final`, `fix`.
- PRs target `develop` and are reviewed by the team leader. Merged work is pushed to `develop` to make sure everything works together (build, lint, tests, Swagger, server starts).
- **Only when `develop` is verified working:** the team leader pulls the latest `main`, merges `develop` into it (conflict-free, via PR) and re-checks. Never merge broken code into `main`.

## AI usage
Log every prompt that materially helped in `AI_PROMPTS.txt` (date, student, tool, requirement, prompt, how output was used). Never put secrets in prompts. Review all AI output; every member must be able to explain their code.

## Workflow
Plan, implement in small steps, verify (tests/lint/Swagger), read the full diff, log AI usage, open PR, review, CI, merge.
