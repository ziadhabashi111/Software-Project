---
name: add-frontend-page
description: Use when adding or changing a Travel Platform Next.js page, route or frontend component (Milestone 2).
---

# Add Frontend Page

1. Read `docs/milestone-2-plan.md` (your rows: task, route folder, requirement IDs, priority, what you wait on) and `docs/frontend-architecture.md`. Confirm the route folder is yours; if not, stop and ask.
2. Open Swagger (`/api/docs`) for every endpoint the page calls. Write down the real request, response, status codes and error `code`s. Never guess a field.
3. Before coding, state: the route path, the rendering strategy and why (ISR, dynamic SSR, client component), what is fetched on the server and what in the browser, which role may see it, and the loading, error, empty and forbidden states.
4. Types go in `lib/types/<module>.ts`, calls in `lib/api/<module>.ts`. Reuse `components/ui/*`, `lib/auth`, `lib/format` and the shared components in section 6 of the architecture doc. If a shared piece is not merged yet, build against its agreed name and props with a placeholder.
5. Keep `page.tsx` thin and server-side; put forms and interaction in `components/<module>/` as client components. Add `loading.tsx` and `error.tsx`; add `generateMetadata` on public pages.
6. Mutations: call `api()` from the browser, disable the button while busy, show field errors from `errors[]`, branch on `code`, toast on success, confirm first if destructive, then refresh the data (and call `revalidatePublic` if public content changed).
7. Never: `localStorage` or `sessionStorage`, direct `fetch`, `/auth/refresh`, raw hex or arbitrary Tailwind values, a new package, `any`, a change to the backend or to someone else's folder, edits to `.env` files.
8. Verify in `frontend/`: `npm run lint`, `npx tsc --noEmit`, `node scripts/check-rules.mjs`, `npm run build` (check the route shows the rendering you intended). Then by hand: the intended role end to end including one failure, a guest, a wrong role, 375 px width, refresh and pasted URL.
9. Branch `feature/<REQ-ID>-<description>` from latest `develop`; commit `feat(<module>): ...`; pull `develop` before pushing; fill in the frontend section of the PR template; log AI usage in `AI_PROMPTS.txt`.
