# Milestone 2 plan: frontend and integration

**Deadline: Fri 11/12/2026.** The submission is `main` on that day. Code freeze is **Wed 9/12 (evening)**; Thu 10/12 is the all-roles walkthrough and bug-fix day; Fri 11/12 is `develop` into `main` plus a fresh-clone check.

Read this file first, then `PROJECT_BREAKDOWN.md` section 6 (your brief), `AGENTS.md`, and the Swagger UI at `/api/docs` for the endpoints you call. Each member owns their own folder under `frontend/app/` so pull requests do not collide.

---

## 1. Where we are (6/12)

- The backend (Milestone 1) is finished, verified and merged into `main`. All 150 endpoints are documented in Swagger.
- The frontend is only the starter: `frontend/lib/api.ts` (a fetch wrapper with `credentials: 'include'`), a root layout and a placeholder home page. There is **no shell, no design system, no auth context and no styling library yet**.
- Nothing has been merged into `develop` since 20/11.
- Five days remain, roughly three working days once the shell exists, so every task is marked P1, P2 or P3. **Do P1 first, always.**

| Priority | Meaning | Merged by |
|---|---|---|
| **P1** | Needed for the all-roles walkthrough (guest, user, airline moderator, hotel moderator, admin). | **Tue 8/12** |
| **P2** | The rest of your mandatory module. | **Wed 9/12 (freeze)** |
| **P3** | Bonus UI or bonus backend. Only after your P1 and P2 are merged. Dropped if not merged by the freeze, not rushed. | by freeze or dropped |

## 2. Schedule

| When | What |
|---|---|
| Sat 6/12 | Habashi builds the shared shell (section 3). Everyone else reads their endpoints in Swagger, lists the routes they need, and starts their pages on their own branch against `lib/api.ts` (plain components are fine; restyle once the shell lands). |
| **Sun 7/12 (morning)** | **Shell merged into `develop`. Everyone runs `git pull origin develop` and rebases onto it.** |
| Sun 7/12 to Tue 8/12 | P1 pull requests, small, merged as soon as CI is green. |
| Wed 9/12 | P2 pull requests. **Freeze in the evening:** only bug fixes after this. |
| Thu 10/12 | Everyone checks their own module as every role they touch. Final README and `AI_PROMPTS.txt`. |
| Fri 11/12 | Habashi merges verified `develop` into `main`, fresh-clone check, builds the zip. |

Workflow (unchanged from M1): branch `feature/<REQ-ID>-<description>` from latest `develop`; pull `develop` before you push; PR into `develop`, reviewed by Habashi; never merge with conflicts; `develop` into `main` only when verified. Add an `AI_PROMPTS.txt` entry for every prompt that materially helped.

## 3. The shared shell (Habashi, due Sun 7/12 morning)

Everyone builds on this, so it ships first and stays small. The names below are fixed, so you can code against them today before it lands.

- **Styling:** Tailwind CSS, installed once in the shell PR. Nobody else adds a UI library.
- `frontend/components/ui/`: `Button`, `FormField` (label, input, field-level error), `DataTable` (pagination, 10 per page), `ConfirmDialog` (every destructive action, GEN-03), `EmptyState` (GEN-04), `Loading`, `ErrorState`, `Toast`.
- `frontend/lib/auth.tsx`: an auth context from `GET /api/auth/me` with `useAuth()` (`user`, `role`, `loading`) and `<RequireRole roles={[...]}>` that sends a guest to login and **returns them to the action afterwards** (ACC-10). UI convenience only; the backend still enforces every rule.
- `frontend/lib/api.ts`: the existing `api()` plus a helper that turns the backend's `errors: [{ field, messages }]` into field-level form errors (GEN-02).
- `frontend/lib/seo.ts`: a metadata helper (title, description) for public pages.
- A role-based navigation bar and a responsive layout (desktop, tablet, mobile).
- A one-page usage guide in `frontend/README.md`.

Rules for every page (from `AGENTS.md`):

- Tokens only in httpOnly cookies. **Never** `localStorage` or `sessionStorage`.
- Talk to the REST API only; never to MongoDB, Stripe secret keys or FXRatesAPI.
- Rendering: **ISR** for published posts and public itineraries; **dynamic SSR** for search, dashboards and bookings; **client components** for likes, comments and forms. Add one line in your PR saying which you used and why.
- Loading, error and empty states; confirm before destructive actions; works at phone width.
- No `any` unless unavoidable. No new packages beyond Tailwind (Habashi) and the two Stripe packages (Ziad).

---

## 4. Who builds what

Every mandatory requirement ID below is from `docs/requirements/REQUIREMENTS.md`. Bonus IDs are in section 5.

### Habashi (lead): shell, accounts, itinerary editor, email notifications

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | The shared shell (section 3) | `components/`, `lib/` | GEN-14 to 17, ACC-10 |
| P1 | Register (consent checkbox, inline errors), login (generic / lockout / suspended messages, landing page per role), forced password change | `app/(auth)/` | ACC-01, 04, 05, 06, 08, 19 |
| P1 | Profile (name, phone, preferred currency), change password, deactivate account with confirmation | `app/account/` | ACC-09, 11, 12 |
| P1 | Admin accounts: list with search, filter and pagination; create moderator; suspend and reactivate; deactivate and reactivate a provider | `app/admin/accounts/` | ACC-13, 14, 15, 16, 17 |
| P1 | My itineraries (create, edit, delete with confirmation) and the editor: days, city groups with subtotals, activities, images, reorder, visibility toggle. Mounts Youssef's budget panel and flight search, and Noureldin's hotel suggestions | `app/itineraries/` | ITN-01, 03, 05, 07, 08, 09, 10, 12, 20 |
| P2 | Admin audit logs (list with filters and pagination) | `app/admin/audit-logs/` | GEN-07 |
| P3 | Verify-email banner with resend; forgot-password and reset-password pages | `app/(auth)/` | ACC-02, ACC-07 |
| P3 | Linked-bookings panel in the editor (attach a confirmed flight or hotel booking to a day) | `app/itineraries/` | ITN-27 |
| P3 | **Bonus to finish — GEN-01-B email notifications (backend).** Send the booking-confirmation, cancellation, refund, flight-schedule-change and account/provider-suspension notifications, and moderator invitations, by email through `MailService`. Verification and reset emails already work; wire the rest into `NotificationService` so in-app notifications keep working if email fails | `backend/src/notifications`, `backend/src/mail` | GEN-01-B |
| Release | Merge `develop` into `main`, fresh-clone check, final zip (11/12) | | |

### Youssef Wahby: flights and the airline moderator

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Flight search and results: one-way / round-trip toggle, passenger types, cabin, price filter, sort, local times with time zones, "no flights found" (dynamic SSR) | `app/flights/` | FLT-11, 12, 15, GEN-06 |
| P1 | Flight details page | `app/flights/[id]/` | FLT-17 |
| P1 | Airline moderator dashboard: airline profile and logo; create, edit and cancel flights (with confirmation); cabins | `app/airline/` | FLT-01, 03, 04, 05, 06, 29 |
| P2 | Baggage policy and cancellation tiers forms; bookings per flight with remaining seats; CSV export | `app/airline/` | FLT-02, 08, 09, 29 |
| P2 | Budget panel (entries, transport costs, totals by category and by day, currency selector, rate date) and "search flights from this itinerary", delivered as components Habashi mounts in the editor | `components/budget/` | ITN-14, 16, 18, 26 |

### Yahia Tarek: flight booking + favourites bonus

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Passenger and baggage form (types validated against date of birth), booking summary, policy acceptance step, hold countdown, then Ziad's payment step | `app/flights/book/` | FLT-12, 19, 21, 22, PAY-02 |
| P1 | Confirmation page with booking reference and e-ticket download | `app/flights/bookings/[id]/` | FLT-23 |
| P1 | My flight bookings (Upcoming, Past, Cancelled); booking details with payment and refund status; cancel flow with refund preview and confirmation dialog | `app/flights/bookings/` | FLT-25, 26 |
| P3 | Change a confirmed booking (date or flight; pay or refund the difference) — UI | `app/flights/bookings/[id]/` | FLT-27 |
| P3 | Seat map and seat picker per passenger — UI | `app/flights/bookings/[id]/` | FLT-28 |
| P3 | **Bonus to finish — BON-02 favourites (backend + UI).** Save hotels and public itineraries to a favourites list and view it (owner-only); hidden, deactivated or private items drop off the list | `backend/src/...`, `app/favourites/` | BON-02 |

### Ziad Mohannad: payments, notifications, admin bookings + analytics bonus

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Reusable payment step `<PaymentStep bookingType bookingId />` with Stripe Elements (no card data reaches our backend), retry on failure, success and failure states. Used by Yahia's and Amina's flows. Install `@stripe/stripe-js` and `@stripe/react-stripe-js` in `frontend/` | `components/payment/`, `app/payments/` | PAY-01, 02 |
| P1 | Notification bell with unread count, list and mark as read | `components/notifications/`, `app/notifications/` | GEN-01 |
| P2 | Payment and refund status views | `app/payments/[id]/` | PAY-03 |
| P2 | Admin bookings list with filters (provider, status, date) and pagination | `app/admin/bookings/` | ACC-17 |
| P3 | **Bonus to finish — BON-01 admin analytics (backend + UI).** Admin-only endpoint for bookings and revenue per provider over a selected period (revenue net of refunds, documented in Swagger) and the dashboard | `backend/src/admin`, `app/admin/analytics/` | BON-01 |

### Amina: hotel booking and reviews

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Room selection with guest assignment per room, booking summary, policy acceptance, hold countdown, then Ziad's payment step | `app/hotels/book/` | HTL-16, 17, 18, PAY-02 |
| P1 | My hotel bookings (Upcoming, Past, Cancelled); booking details; cancel flow with refund preview and confirmation | `app/hotels/bookings/` | HTL-20, 21 |
| P2 | Review form (rating and text) and review list on completed stays | `app/hotels/bookings/[id]/review/` | HTL-23, 24 |
| P3 | Hotel moderator replies to reviews — UI | `app/hotel-moderator/reviews/` | HTL-26 |

### Ahmed Ismail: blog, admin reports, public itineraries

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Blog listing and search (dynamic SSR), published post page (ISR plus metadata), author page (ISR), tag pages | `app/blog/` | BLG-02, 08, 09, 12 |
| P1 | Post editor with drafts (create, edit, publish, delete, tags, images) | `app/blog/new/`, `app/blog/mine/` | BLG-01, 03, 04, 10 |
| P1 | Public itinerary search (dynamic SSR) and detail page (ISR plus metadata), with the clone button *(moved from Noureldin)* | `app/itineraries/public/` | ITN-21 |
| P2 | Likes and comments (client components); a reusable `<ReportButton type id />` for posts, comments, reviews and itineraries | `app/blog/`, `components/report/` | BLG-05, 06, 07, GEN-09 |
| P2 | Admin reports queue (dismiss, hide, delete) | `app/admin/reports/` | GEN-09, GEN-10 |
| P3 | Attach one of your public itineraries to a post (picker in the editor, summary card on the post page) — UI | `app/blog/` | BLG-13 |

### Noureldin: hotel search and hotel moderator reservations

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Hotel search and results: city or country, dates, guests, rooms, price filter and sort (dynamic SSR) | `app/hotels/` | HTL-11, 12 |
| P1 | Hotel details page: profile, photos, amenities, policy, reviews, available rooms for the searched dates | `app/hotels/[id]/` | HTL-02, 15, 24 |
| P2 | Hotel moderator reservations view (guest, dates, status) | `app/hotel-moderator/reservations/` | HTL-22 |
| P2 | Hotel suggestions for a city group, delivered as a component Habashi mounts in the editor | `components/hotels/` | ITN-25 |
| P3 | Download-as-PDF button on itinerary pages — UI | `app/itineraries/` | ITN-28 |

### Abdelrahman: hotel moderator dashboard

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Hotel profile and photos; rooms (create, edit, deactivate with confirmation) | `app/hotel-moderator/` | HTL-01, 03, 05 |
| P1 | Availability and blocked dates | `app/hotel-moderator/availability/` | HTL-04, 06 |
| P2 | Per-room status calendar; check-in and check-out times; cancellation tiers | `app/hotel-moderator/` | HTL-08, 09, 10 |

---

## 5. All bonuses (complete list)

Eight bonuses have a finished, merged backend and need only their UI. Three still need backend work and are assigned to Ziad, Yahia and Habashi to finish. Cloud deployment is handled last (section 6). Nobody starts bonus work until their own P1 and P2 are merged; anything not merged by the Wed 9/12 freeze is dropped.

| Bonus | Backend status | What is left | Owner | Priority |
|---|---|---|---|---|
| ACC-02 email verification | Done | Verify-email banner + resend UI | Habashi | P3 |
| ACC-07 forgot / reset password | Done | Forgot and reset pages | Habashi | P3 |
| ITN-27 link bookings to itinerary days | Done | Linked-bookings panel in the editor | Habashi | P3 |
| ITN-28 itinerary PDF export | Done | Download-as-PDF button | Noureldin | P3 |
| BLG-13 attach an itinerary to a post | Done | Picker in editor + summary card on post | Ahmed | P3 |
| FLT-27 change a flight booking | Done | Change-flight UI (pay / refund difference) | Yahia | P3 |
| FLT-28 seat selection | Done | Seat map + picker UI | Yahia | P3 |
| HTL-26 hotel moderator review replies | Done | Reply box in the moderator review list | Amina | P3 |
| **GEN-01-B email notifications** | **Partly done** (verification and reset emails only) | Backend: send booking, cancellation, refund, schedule-change and suspension emails, and moderator invitations, via `MailService` | **Habashi** | P3 |
| **BON-01 admin analytics** | **Not started** | Backend endpoint (bookings and revenue per provider, revenue net of refunds) + admin dashboard | **Ziad** | P3 |
| **BON-02 favourites** | **Not started** | Backend (save / remove / list favourite hotels and public itineraries, owner-only) + UI | **Yahia** | P3 |

## 6. Cloud deployment — the very last thing

Deployment is done **only after everything else is finished, verified and merged into `main`**, and only if time allows. It is not scheduled into the three build days above and it blocks no one.

- The go/no-go date in the original plan (Sat 5/12) has passed with no rehearsal, so deployment is now a judgement call by Habashi after the 11/12 submission is safe on `main`.
- If attempted: deploy the backend (Render, Railway or Fly.io) and the frontend (Vercel), set environment variables in the dashboards only (`TRUST_PROXY=true`, the exact `FRONTEND_URL`), connect to Atlas, seed once, register the Stripe webhook for the deployed backend and test one payment (Ziad).
- **Warning:** with the deployment bonus, only the deployed version is graded, so a broken deployment would also cost mandatory marks. Do not opt in unless the deployed app passes the full all-roles walkthrough. If it cannot be made to pass, do not apply for this bonus.
- Owner: Habashi (with Ziad for Stripe).

## 7. Definition of done for every pull request

- Lint, `tsc` and `npm run build` pass in `frontend/`. CI is green.
- The page works as the role it is for; a different role or a guest is turned away (the backend enforces it, the UI shows a friendly message).
- Loading, error and empty states exist; destructive actions ask first; the layout works on a phone.
- Field-level errors from the backend are shown next to the field.
- `AI_PROMPTS.txt` has your entry, and you can explain every line you submit.
