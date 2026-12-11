# Frontend architecture (Milestone 2)

One page of rules so seven people (and their AI assistants) build one frontend, not seven. Read it after `docs/milestone-2-plan.md` (who builds what, and when) and before you write a page.

- **Truth for endpoints:** Swagger at `http://localhost:3000/api/docs`. Check the real request and response there; never guess a field name.
- **Truth for ownership and dates:** `docs/milestone-2-plan.md`. Where it disagrees with `PROJECT_BREAKDOWN.md` or `docs/issues.md`, the plan wins.
- **Status:** sections marked **(shell)** describe pieces Habashi's shell PR provides. Until it lands, code against the names here. If the shell ships a different name, the shell wins and this file is updated in the same PR.

---

## 1. Folder layout

```
frontend/
  app/                    routes only: page.tsx, layout.tsx, loading.tsx, error.tsx, not-found.tsx
    (auth)/  account/  admin/  airline/  hotel-moderator/
    flights/  hotels/  itineraries/  blog/  payments/  notifications/  favourites/
  components/
    ui/                   (shell) Button, FormField, DataTable, ConfirmDialog, EmptyState,
                          Loading, ErrorState, Toast. Shared by everyone, owned by Habashi.
    <module>/             one folder per module: flights, flight-bookings, hotels, hotel-bookings,
                          payment, notifications, report, budget, itineraries, blog, admin
  lib/
    api.ts                (shell) browser API client: api(), ApiRequestError, single refresh
    api.server.ts         (shell) serverApi(): GET from server components, forwards cookies
    auth.tsx              (shell) AuthProvider, useAuth(), <RequireRole>
    auth.server.ts        (shell) getCurrentUser(), requireRole() for server components
    seo.ts                (shell) metadata helper
    format.ts             (shell) money, dates, airport-local times, status labels
    revalidate.ts         (shell) server action that refreshes ISR pages
    types/<module>.ts     response and request types, one file per backend module
    api/<module>.ts       typed functions per backend module (getFlightBooking, cancelHotelBooking...)
  scripts/check-rules.mjs rule gate, run before every push
```

Rules:

1. **Route files stay thin.** A `page.tsx` reads `params` / `searchParams`, fetches, sets metadata and renders components. Forms, tables and step logic live in `components/<module>/`. Aim for under about 120 lines per route file.
2. **`components/ui/` holds only what two or more modules use.** A component with one consumer lives with that consumer in `components/<module>/`. Move it to `ui/` when a second module needs it, with Habashi's agreement.
3. **Nobody edits another member's folder.** Need a change in `components/ui/`, `lib/` or someone's module? Ask the owner or open a small separate PR to them. Shared route folders are split by sub-folder as in the plan; a `layout.tsx` belongs to the member who owns the parent folder (`app/flights/layout.tsx` is Youssef's, `app/hotel-moderator/layout.tsx` is Abdelrahman's, `app/itineraries/layout.tsx` and everything in `app/admin/` layouts and nav are Habashi's).
4. **No route handlers under `app/api/`.** The backend already owns `/api`, and the frontend talks to the REST API only.
5. Import with the `@/` alias (`@/components/ui/Button`, `@/lib/api`).

## 2. Rendering: which strategy and how to write it

Graded: the app must not use one strategy, and you must justify yours. Put one line in the PR saying which you used and why.

| Page | Strategy | How |
|---|---|---|
| Published post, author page, public itinerary detail | **ISR** | Server component. Anonymous `fetch` with `next: { revalidate: 60 }`. `generateMetadata` for SEO. **Never** reads cookies. |
| Blog list/search, public itinerary search, flight and hotel search | **Dynamic SSR** | Server component reads `searchParams` and fetches with `cache: 'no-store'`. The search form is a client component that pushes a new URL. |
| My bookings, booking detail, private itinerary, admin and moderator dashboards | **Dynamic SSR** | Server component calls `serverApi()` (cookies forwarded), passes data to client components for actions. |
| Editors (post, itinerary), booking steps, payment | Dynamic SSR shell + **client components** | Server component loads initial data; the form or stepper is `'use client'`. |
| Likes, comments, notification bell, report button, clone button, favourite button | **Client components** | Fetch after mount with `api()`. |

Rules:

1. **Do not put `'use client'` at the top of a `page.tsx`.** Push it down to the smallest interactive component. A page that is all client-side is the single-strategy mistake the brief warns about.
2. **An ISR page never calls `cookies()`, `serverApi()` or `getCurrentUser()`.** Any of them silently turns the page dynamic. Anything that depends on the viewer (liked or not, "report", "clone", "edit") is a client island inside the static page.
3. **Next.js 15:** `params` and `searchParams` are Promises (`const { id } = await params`), `cookies()` is async, and `fetch` is not cached unless you ask.
4. **The URL is the state for search and lists.** Filters, sort and `page` live in `searchParams` so refresh, back and shared links work (GEN-14). Do not keep them only in `useState`.
5. **An entity page identifies itself in the path** (`/flights/bookings/[id]`, `/hotels/[id]`, `/blog/[slug]`). Never pass a whole object through the query string or rely on state from the previous page: every page must load correctly from a pasted link or a refresh. Query params are for modifiers only (`?checkIn=`, `?next=`).
6. Every route segment that fetches gets a `loading.tsx` and an `error.tsx`; detail pages call `notFound()` on a 404.

## 3. Talking to the API

### 3.1 Browser: `api()` in `lib/api.ts` **(shell)**

The only way a client component calls the backend. It must:

- send `credentials: 'include'` (tokens are httpOnly cookies; never read or store them);
- set `Content-Type: application/json` **only** when the body is not `FormData` (image uploads are multipart, GEN-08);
- return `undefined` for `204` instead of parsing JSON (15 endpoints answer 204);
- offer a way to get a `Blob` for downloads (e-ticket PDF, itinerary PDF, airline CSV export);
- throw `ApiRequestError` carrying `status`, `message`, `code` and `errors`;
- handle an expired access token in **one** place (3.3).

Do not call `fetch` directly from a component, and do not write a second wrapper.

### 3.2 Server components: `serverApi()` in `lib/api.server.ts` **(shell)**

`credentials: 'include'` does nothing on the server, so authenticated SSR pages need a helper that reads the request cookies with `cookies()` from `next/headers` and forwards them as a `Cookie` header, with `cache: 'no-store'`.

- `serverApi()` is for **GET only**. Every mutation, and every auth call (login, logout, refresh, register), is made from the browser with `api()`. The backend sets and rotates cookies in its response; a server-side call would swallow the `Set-Cookie`.
- It works locally because cookies are scoped to `localhost` regardless of port. In deployment the frontend forwards `/api` to the backend (the rewrite in `next.config.ts`, switched on by `BACKEND_URL`) so the browser sends the cookies to Next as well.

### 3.3 Session refresh: one path only

The access token lasts about 15 minutes. `POST /auth/refresh` **rotates** the refresh token, and reusing an old one **revokes the whole session**. Two refresh calls racing each other log the user out.

- `api()` owns refresh. On a `401` it calls `/auth/refresh` through a **single shared promise** (all concurrent 401s wait on the same call), then retries the original request once. If refresh fails, it clears the auth context and sends the user to login with `?next=`.
- **Never call `/auth/refresh` anywhere else**: not in a page, not in a hook, and never from the server.
- A `401` during SSR means "access token expired", not "logged out". `serverApi()` signals it and the page renders the shell's small client component that refreshes in the browser and calls `router.refresh()`. Only a failed refresh redirects to login.
- A `403` with `code: 'PASSWORD_CHANGE_REQUIRED'` sends the user to the forced password change page (ACC-13).

### 3.4 Errors

Every error from the backend has one shape:

```ts
{ statusCode, error, message: string | string[], errors?: { field: string; messages: string[] }[], code?: string, path, timestamp }
```

- `errors` are field-level validation messages: show each next to its field with the shell helper (GEN-02). Never show only "Validation failed".
- `code` is the machine-readable reason. **Branch on `code`, never on the message text.** Codes your UI must handle where relevant:

| Area | Codes |
|---|---|
| Holds and payment | `HOLD_EXPIRED`, `POLICIES_NOT_ACCEPTED`, `ALREADY_PAID`, `NOT_PAYABLE`, `NOT_PENDING`, `PRICE_CHANGED` |
| Flights | `SEATS_UNAVAILABLE`, `FLIGHT_CHANGED`, `FLIGHT_NOT_SCHEDULED`, `ALREADY_DEPARTED`, `NOT_CHANGEABLE`, `CHANGE_PENDING`, `TICKET_NOT_AVAILABLE` |
| Hotels | `ROOMS_UNAVAILABLE`, `CHECK_IN_REACHED`, `HOTEL_SEARCH_UNAVAILABLE`, `STAY_NOT_COMPLETED`, `REVIEW_EXISTS` |
| Cancel and refund | `NOT_CANCELLABLE`, `NOTHING_TO_REFUND` |
| Accounts | `PASSWORD_CHANGE_REQUIRED`, `EMAIL_NOT_VERIFIED`, `UPCOMING_BOOKINGS`, `RATE_LIMITED` |
| Community | `ALREADY_LIKED`, `ALREADY_REPORTED` |
| Itineraries and budget | `MAX_DAYS_REACHED`, `RATES_UNAVAILABLE`, `RATE_UNAVAILABLE` |
| Uploads | `TOO_MANY_UNUSED_UPLOADS` |

- Statuses: `401` goes through refresh (3.3); `403` shows a friendly "you do not have access" state, not a blank page; `404` calls `notFound()`; `409` is a business conflict, show its message and a way forward; `429` asks the user to wait; `5xx` shows `ErrorState` with a retry.

### 3.5 Types and per-module API files

- Types for one backend module live in `lib/types/<module>.ts`, written from Swagger and owned by the member who owns that module's pages. Need another module's type? Import it; do not redeclare it.
- Shared types the shell exports: `Paginated<T>` = `{ items: T[]; total: number; page: number; limit: number }` (pages start at **1**, `limit` is at most 10, GEN-05), `Role` = `'user' | 'admin' | 'airline_moderator' | 'hotel_moderator'`, `BookingStatus` = `'PENDING_PAYMENT' | 'CONFIRMED' | 'COMPLETED' | 'EXPIRED' | 'CANCELLED'`.
- Put calls in `lib/api/<module>.ts` as typed functions. Components call `cancelFlightBooking(id)`, not `api('/flight-bookings/' + id + '/cancel', ...)`, so a path lives in one place.
- No `any`. An unknown response is `unknown` until narrowed.

## 4. Auth and roles in the UI

- `useAuth()` gives client components `user`, `role`, `loading`. `<RequireRole roles={[...]}>` guards client trees. Server components use `getCurrentUser()` / `requireRole()` from `lib/auth.server.ts`.
- Guards are a convenience. The backend enforces every rule; never hide a security decision in the UI only (GEN-13).
- ACC-10: a guest who tries a protected action goes to `/login?next=<path and query>` and lands back on that action after login. Use the one `next` parameter name everywhere.
- Never render another role's controls and hope the API rejects them: check the role, and still handle the `403`.
- Tokens: httpOnly cookies only. **No `localStorage` or `sessionStorage` for tokens or user data.** `scripts/check-rules.mjs` fails on either word.

## 5. Keeping ISR pages fresh

A hidden or deleted post that stays public is a moderation bug.

1. Every ISR page sets `revalidate = 60`, so nothing stays stale for more than a minute.
2. After any change to public content, call the shell's server action from the client right after the mutation succeeds: `await revalidatePublic('post', slug)` / `('itinerary', id)` / `('author', id)`. This covers the author's edit, publish, unpublish and delete, the visibility toggle on an itinerary, and the admin's hide and delete in the reports queue.
3. When the backend answers 404 for hidden or deleted content, the page calls `notFound()`.

## 6. Shared component contracts

Names come from the plan. Props are fixed here so both sides can build before the other lands.

| Component | Owner | Props |
|---|---|---|
| `<PaymentStep>` in `components/payment/` | Ziad | `bookingType: 'flight' \| 'hotel' \| 'flight-change'`, `bookingId: string`, `onSuccess(): void`, `onExpired(): void` |
| `<ReportButton>` in `components/report/` | Ahmed | `type: 'post' \| 'comment' \| 'review' \| 'itinerary'`, `id: string` |
| `<HoldCountdown>` in `components/payment/` | Ziad | `expiresAt: string` (ISO from the backend), `onExpired(): void` |
| `<PolicyAcceptance>` in `components/payment/` | Ziad | `bookingType`, `bookingId`, `onAccepted(): void` |
| `<BudgetPanel>`, `<ItineraryFlightSearch>` in `components/budget/` | Youssef | `itineraryId: string` |
| `<HotelSuggestions>` in `components/hotels/` | Noureldin | `itineraryId: string`, `group: number` (the city group, from 1, as `GET /itineraries/:id/hotels` takes it) |
| `<HotelCard>` in `components/hotels/` | Noureldin | `hotel: HotelSummary`, `stay?: { checkIn, checkOut }` |
| `<PublicItineraryCard>` in `components/itineraries/` | Ahmed | `itinerary: PublicItinerarySummary` |

Owners: confirm or correct your row in the PR that ships the component. Consumers: build against the row with a placeholder until then.

Payment rules for everyone who mounts `<PaymentStep>`:

- A booking is Confirmed **only by the backend's Stripe webhook**. A successful Stripe response in the browser is not confirmation. After Stripe succeeds, poll the booking until it is `CONFIRMED`, and only then show the confirmation page.
- The hold countdown runs from the backend's expiry timestamp, never from a timer started in the browser. On `HOLD_EXPIRED`, stop and send the user back to search.
- Card fields are Stripe Elements only. No card data in our state, logs or requests.

## 7. Formatting: one helper set in `lib/format.ts` **(shell)**

No date or number library; use `Intl`. Never format inline in a component.

- **Money:** amounts arrive in major units (for example `129.5`), booking prices are always the platform currency (USD, PAY-04). Use `formatMoney(amount, currency)`. Only itinerary budgets convert currencies, and they show the rate date (ITN-18).
- **Flight times (GEN-06):** show each time in **its airport's** IANA zone with `formatAirportTime(iso, timeZone)`. Never `new Date(x).toLocaleString()`, which renders in the viewer's zone.
- **Flight time inputs (airline moderator):** the API takes the **local wall time at the airport** and stores UTC itself. Send the `datetime-local` value as typed. Never `new Date(value).toISOString()`, which converts using the browser's zone and shifts the flight.
- **Dates only** (`check-in`, start date, date of birth) are `YYYY-MM-DD` strings. Do not pass them through `new Date()` and back; that shifts the day in some zones.
- **A missing value renders as a dash, never as `0`.** A null price is not "$0.00".
- **Status labels and colours** come from one map (`bookingStatusBadge(status)`, refund and payment status likewise). No inline `status === 'CONFIRMED' ? 'green' : ...`.

## 8. UI rules (GEN-02 to 05, GEN-14 to 17)

1. **Loading, error and empty are three different states.** Never branch on loading alone: a failed fetch must show `ErrorState` with a retry, not "You have no bookings". Use `DataTable` or the shell's states, which keep them apart.
2. **Every mutation has visible feedback:** a disabled, busy button while it runs, a toast on success, and on failure the field errors or the message. A write that fails silently is a bug.
3. **Confirm before every destructive action** with `ConfirmDialog` (delete, cancel, suspend, deactivate, hide). The dialog says what will happen, including the refund preview for a cancellation (GEN-03).
4. **Paginate on the server.** Lists use the API's `page` and `limit` (10). Sorting and filtering go to the API as query params; never sort or filter only the ten rows on screen.
5. **Design tokens only.** Colours, spacing, radius and type come from the shell's Tailwind theme. No raw hex, no arbitrary values (`bg-[#1a2b3c]`, `w-[437px]`), no inline `style` for colour. Status colours (success, warning, danger) are separate tokens from the brand colour.
6. **No new packages.** Tailwind (Habashi) and the two Stripe packages (Ziad) are the whole list. No UI kit, form library, date library, data-fetching library, icon pack or test runner. Ask Habashi first if you believe one is unavoidable.
7. **Forms:** every input has a visible `<label>`, the right `type` and `autoComplete`, client hints for obvious mistakes, and the backend's field errors after submit. Leaving a dirty form asks first; cancelling returns to where the user came from without losing unrelated data (GEN-14).
8. **Responsive:** build mobile-first and check 375, 768 and 1280 pixels. Tables scroll inside their own container or collapse to cards; no horizontal page scroll.
9. **Accessible basics:** real `<button>` and `<a>` elements, keyboard-reachable dialogs and menus with focus returned on close, `alt` on images, visible focus rings, colour never the only signal.
10. **Images** uploaded to the backend are JPG or PNG, up to 5 MB, up to 5 per post, activity or hotel (GEN-08). Check before upload to give a fast message, and still show the backend's error.

## 9. Backend is frozen

Milestone 1 is graded and on `main`. In Milestone 2:

- Do not change an existing endpoint, DTO or schema to make a page easier. Adapt the page.
- A real backend bug gets its own `fix/<REQ-ID>-...` branch and PR, agreed with the module owner, with tests.
- The only new backend work is the three bonus backends in the plan (GEN-01-B, BON-01, BON-02), built with the `add-api-endpoint` skill.

## 10. Verification (no frontend test runner)

There is no frontend test framework and none may be added. A page is verified by:

```bash
cd frontend
npm run lint
npx tsc --noEmit
node scripts/check-rules.mjs
npm run build
```

then by hand, with the backend running and seeded:

- as the role the page is for, the full flow including one failure (bad input, expired hold, declined test card);
- as a guest and as a wrong role: turned away with a friendly message;
- at 375 pixels wide;
- refresh and a pasted URL on every page of the flow.

`npm run build` prints each route as static (`○`), ISR or dynamic (`ƒ`). Check your routes match section 2 and quote the line in your PR.
