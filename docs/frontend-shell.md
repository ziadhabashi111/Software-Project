# The shared frontend shell — how to use it

The shell (Habashi, GEN-14..17) gives everyone one look, one way to call the
API, and one set of building blocks. Build your pages on it; don't fork or
restyle `components/ui/` or `lib/`. Full rules are in
[`frontend-architecture.md`](./frontend-architecture.md); this is the quick start.

## Run and verify

```bash
cd frontend
npm install        # Tailwind is already in package.json
npm run dev        # http://localhost:3001 (backend on :3000)
npm run check      # lint + typecheck + rule gate — run before every push
npm run build      # confirms your rendering strategy (○ static, ƒ dynamic)
```

## Calling the API

- **Client component:** `import { api } from '@/lib/api'`. It sends the auth
  cookie, refreshes the session once on a 401 (one shared path), returns
  `undefined` on 204, and throws `ApiRequestError` with `.status`, `.code` and
  `.fieldErrors`. For downloads use `apiBlob`.
- **Server component (GET only):** `import { serverApi } from '@/lib/api.server'`.
  It forwards the request cookies. Never mutate or call auth from the server.
- Put typed calls in `lib/api/<module>.ts` and types in `lib/types/<module>.ts`.
  Shared types are in `lib/types/common.ts` (`Role`, `BookingStatus`,
  `Paginated<T>`, `CurrentUser`).

## Who the user is

- Client: `const { user, loading, logout } = useAuth()`. Guard a subtree with
  `<RequireRole roles={['admin']}>…</RequireRole>`.
- Server: `getCurrentUser()` / `requireRole(roles, returnTo)` from
  `@/lib/auth.server` (these read cookies, so never use them on an ISR page).
- Guards are convenience only — the backend enforces every rule, so still
  handle the `403`.

## Building blocks (`@/components/ui/*`)

`Button`, `FormField` (+ `fieldInputClassName`), `DataTable` + `Pagination`,
`ConfirmDialog`, `EmptyState`, `Loading`, `ErrorState`, `Badge`, and
`ToastProvider` + `useToast()`. Loading, error and empty are three separate
states — keep them apart. Confirm every destructive action with `ConfirmDialog`.

## Formatting and SEO

- `@/lib/format`: `formatMoney`, `formatDate`, `formatAirportTime` (pass the
  airport's IANA zone, GEN-06), `bookingStatusBadge`. Never format inline.
- `@/lib/seo`: `pageMetadata({ title, description, path, noindex })` in
  `generateMetadata`. After changing public content, call
  `revalidatePublic(kind, id)` from `@/lib/revalidate`.

## Rules the gate enforces

No `localStorage`/`sessionStorage`, no direct `fetch` in components, no second
API wrapper, no `'use client'` on a `page.tsx`, no `app/api/` route handlers,
no raw hex or arbitrary pixel values (use the theme tokens). Each page renders
its own `<main>` with an `<h1>`; the layout provides the nav and the container.
