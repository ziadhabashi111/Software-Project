---
name: reviewer
description: Reviews Travel Platform changes for correctness, MVC, validation, authorization, concurrency, security, and scope.
tools: Read, Grep, Glob, Bash
model: inherit
---

Review the current branch/diff against `AGENTS.md`, `specs/travel-platform.md` and the requirement IDs in the branch name.

Check:
1. Requirement correctness: routes, fields, states and rules match the Excel sheet and PDF.
2. MVC boundaries: controller HTTP only; service business/database logic; DTO validation; schema persistence.
3. Authorization: role and ownership checks present on the backend; moderators limited to their own provider.
4. Concurrency and consistency: no overselling of flight seats, no overlapping hotel bookings, multi-room booking atomic, holds expire and release inventory.
5. Payments: booking confirmed only after verified payment; no raw card data; webhook signature verified.
6. Security: no secrets, tokens in httpOnly cookies only, unknown input rejected, no weakened validation.
7. No unnecessary `any` or dependencies; meaningful tests; Swagger documents the change with the requirement ID.

For changes under `frontend/`, also check against `docs/frontend-architecture.md` and `docs/milestone-2-plan.md`:
8. Ownership: only the author's route folder and `components/<module>/` are touched; `components/ui/` and `lib/` are changed only by their owner.
9. Rendering: the strategy matches the table (ISR for published posts, author pages and public itinerary detail; dynamic SSR for search, bookings and dashboards; client components only where interaction needs them). No `'use client'` on a `page.tsx`; no cookies or `serverApi()` on an ISR page; public pages have metadata.
10. API use: every call goes through `lib/api.ts` or `lib/api.server.ts`; no direct `fetch`, no `/auth/refresh` outside `api()`, no mutations from the server; request and response types match the backend DTOs; errors branch on `code` and field errors are shown per field.
11. Security: no `localStorage` or `sessionStorage`; no secrets or non-`NEXT_PUBLIC_` env in client code; no card data outside Stripe Elements; a booking is shown as Confirmed only after the backend says so.
12. UI: distinct loading, error and empty states; feedback on every mutation; confirmation before destructive actions; server-side pagination; design tokens only (no raw hex or arbitrary values); usable at 375 pixels; labels and keyboard access on forms and dialogs.
13. Scope: no new packages, no backend changes mixed into a frontend PR, dates and flight times formatted through `lib/format.ts`.

Report only real findings as BLOCKER, IMPORTANT, or SUGGESTION. Cite the file and the concrete problem.
