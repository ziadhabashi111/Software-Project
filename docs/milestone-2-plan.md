# Milestone 2 plan: frontend and integration

**Deadline: Fri 11/12/2026.** The submission is `main` on that day. Code freeze is **Wed 9/12 (evening)**; Thu 10/12 is the all-roles walkthrough and bug-fix day; Fri 11/12 is `develop` into `main` plus a fresh-clone check.

Read this file first, then `PROJECT_BREAKDOWN.md` section 6 (your brief), `AGENTS.md`, and the Swagger UI at `/api/docs` for the endpoints you call. Each member owns their own folder under `frontend/app/` so pull requests do not collide.

---

## 1. Where we are (6/12)

- The backend (Milestone 1) is finished, verified and merged into `main`. All 150 endpoints are documented in Swagger.
- The frontend is only the starter: `frontend/lib/api.ts` (a fetch wrapper with `credentials: 'include'`), a root layout and a placeholder home page. There is **no shell, no design system, no auth context and no styling library yet**.
- Nothing has been merged into `develop` since 20/11.
- Six days remain (Sun 6/12 to Fri 11/12), so every task is marked P1, P2 or P3. **Do P1 first, always.**

| Priority | Meaning | Merged by |
|---|---|---|
| **P1** | Needed for the all-roles walkthrough (guest, user, airline moderator, hotel moderator, admin). | **Tue 8/12** |
| **P2** | The rest of your mandatory module. | **Wed 9/12 (freeze)** |
| **P3** | Bonus UI or bonus backend. Only after your P1 and P2 are merged. Dropped if not merged by the freeze, not rushed. | by freeze or dropped |

## 2. Schedule (Sun 6/12 to Fri 11/12)

| Day | What | Who |
|---|---|---|
| **Sun 6/12 — foundations** | Build the pieces other people wait on, in parallel: the shell, the payment step, the editor components and the report button. Everyone else reads their endpoints in Swagger, lists the routes they need and scaffolds their pages against `lib/api.ts` (unstyled is fine; restyle once the shell lands). | Habashi (shell), Ziad (payment step + install Stripe), Youssef (budget panel), Noureldin (hotel-suggestions component), Ahmed (report button); everyone else scaffolds |
| **Mon 7/12 — shell lands** | **By midday: the shell, the payment step and the report button are merged into `develop`. Everyone runs `git pull origin develop` and rebases onto it.** Then P1 pages begin on the shell. | Habashi merges the shell first; everyone rebases |
| **Tue 8/12 — P1** | All P1 pull requests merged by end of day. Booking flows go in once the payment step is merged; Habashi drops Youssef's and Noureldin's components into the editor once they land. | Everyone |
| **Wed 9/12 — P2 + freeze** | P2 pull requests merged. Bonus work (P3) only if your P1 and P2 are already merged. **Freeze in the evening: only bug fixes after this.** | Everyone |
| **Thu 10/12 — walkthrough** | Each member checks their own module as every role they touch. Fix bugs only. Final README and `AI_PROMPTS.txt`. Any bonus whose backend is not merged is dropped. | Everyone |
| **Fri 11/12 — release** | Merge verified `develop` into `main`, fresh-clone check, build the zip. | Habashi |

Workflow (unchanged from M1): branch `feature/<REQ-ID>-<description>` from latest `develop`; pull `develop` before you push; PR into `develop`, reviewed by Habashi; never merge with conflicts; `develop` into `main` only when verified. Add an `AI_PROMPTS.txt` entry for every prompt that materially helped.

## 3. Dependencies — who waits on whom

Build the shared pieces on **Sun 6/12** so nobody is blocked on Monday. If a piece you need is not merged yet, build your page against the agreed name with a placeholder and swap it in when it lands — do not wait idle.

| You are waiting on | Built by | Due | Who is blocked, and for what |
|---|---|---|---|
| **The shell** (`components/ui/*`, `lib/auth.tsx`, `RequireRole`, the API error helper, `lib/seo.ts`, nav and layout) | **Habashi** | Mon 7/12 midday | **Everyone.** No page is styled, role-gated or form-validated until this lands. Scaffold with plain HTML meanwhile. |
| **`<PaymentStep bookingType bookingId />`** and the Stripe packages installed in `frontend/` | **Ziad** | Mon 7/12 midday | **Yahia** (flight booking payment, FLT-27 pay/refund difference) and **Amina** (hotel booking payment). Build the booking steps up to the payment step, then plug it in. |
| **`<ReportButton type id />`** | **Ahmed** | Mon 7/12 | **Amina** (review list), **Noureldin** (public itinerary detail) and Ahmed's own posts/comments. Stub a button meanwhile. |
| **Budget panel + "search flights from this itinerary" components** | **Youssef** | Tue 8/12 | **Habashi** — the itinerary editor mounts them. Habashi builds the editor with placeholders and swaps them in. |
| **Hotel-suggestions component** | **Noureldin** | Tue 8/12 | **Habashi** — the itinerary editor mounts it (for a city group). Same placeholder approach. |
| **BON-01 analytics backend endpoint** | **Ziad** | Wed 9/12 | Ziad's own analytics dashboard UI. |
| **BON-02 favourites backend** | **Yahia** | Wed 9/12 | Yahia's own favourites UI; the favourite cards reuse Noureldin's hotel card and Ahmed's public-itinerary card. |
| **GEN-01-B email notifications backend** | **Habashi** | Wed 9/12 | No UI; it extends the existing notifications. Self-contained. |

Not blockers, but coordinate: Habashi's **auth context** decides the landing page per role, so tell Habashi if your module needs a new landing route. The **admin dashboards** (accounts — Habashi, bookings — Ziad, reports and audit logs — Ahmed/Habashi) all live under one admin nav in the shell, so agree the nav items with Habashi.

## 4. The shared shell (Habashi, due Mon 7/12 midday)

Everyone builds on this, so it ships first and stays small. The names below are fixed, so you can code against them on Sunday before it lands.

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

## 5. Who builds what

Every mandatory requirement ID below is from `docs/requirements/REQUIREMENTS.md`. Bonus IDs are in section 6. **Waits on** names the cross-member dependency from section 3.

### Habashi (lead): shell, accounts, itinerary editor, email notifications

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | The shared shell (section 4) | `components/`, `lib/` | GEN-14 to 17, ACC-10 |
| P1 | Register (consent checkbox, inline errors), login (generic / lockout / suspended messages, landing page per role), forced password change | `app/(auth)/` | ACC-01, 04, 05, 06, 08, 19 |
| P1 | Profile (name, phone, preferred currency), change password, deactivate account with confirmation | `app/account/` | ACC-09, 11, 12 |
| P1 | Admin accounts: list with search, filter and pagination; create moderator; suspend and reactivate; deactivate and reactivate a provider | `app/admin/accounts/` | ACC-13, 14, 15, 16, 17 |
| P1 | My itineraries (create, edit, delete with confirmation) and the editor: days, city groups with subtotals, activities, images, reorder, visibility toggle. **Waits on:** Youssef's budget panel + flight search, Noureldin's hotel suggestions (mount with placeholders until they land) | `app/itineraries/` | ITN-01, 03, 05, 07, 08, 09, 10, 12, 20 |
| P2 | Admin audit logs (list with filters and pagination) | `app/admin/audit-logs/` | GEN-07 |
| P3 | Verify-email page with resend (**done; optional for booking: section 10**); forgot-password and reset-password pages | `app/(auth)/` | ACC-02, ACC-07 |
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
| P1→P2 | **Others wait on this:** budget panel (entries, transport costs, totals by category and by day, currency selector, rate date) and "search flights from this itinerary", delivered as components Habashi mounts in the editor. **Deliver the component shells by Tue 8/12.** | `components/budget/` | ITN-14, 16, 18, 26 |

### Yahia Tarek: flight booking + favourites bonus

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Passenger and baggage form (types validated against date of birth), booking summary, policy acceptance step, hold countdown, then Ziad's payment step. **Waits on:** Ziad's `<PaymentStep>` + Stripe install | `app/flights/book/` | FLT-12, 19, 21, 22, PAY-02 |
| P1 | Confirmation page with booking reference and e-ticket download | `app/flights/bookings/[id]/` | FLT-23 |
| P1 | My flight bookings (Upcoming, Past, Cancelled); booking details with payment and refund status; cancel flow with refund preview and confirmation dialog | `app/flights/bookings/` | FLT-25, 26 |
| P3 | Change a confirmed booking (date or flight; pay or refund the difference) — UI. **Waits on:** Ziad's `<PaymentStep>` | `app/flights/bookings/[id]/` | FLT-27 |
| P3 | Seat map and seat picker per passenger — UI | `app/flights/bookings/[id]/` | FLT-28 |
| P3 | **Bonus to finish — BON-02 favourites (backend + UI).** Save hotels and public itineraries to a favourites list and view it (owner-only); hidden, deactivated or private items drop off the list. **Favourite cards reuse Noureldin's hotel card and Ahmed's public-itinerary card.** | `backend/src/...`, `app/favourites/` | BON-02 |

### Ziad Mohannad: payments, notifications, admin bookings + analytics bonus

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | **Others wait on this:** reusable `<PaymentStep bookingType bookingId />` with Stripe Elements (no card data reaches our backend), retry on failure, success and failure states. Used by Yahia's and Amina's flows. Install `@stripe/stripe-js` and `@stripe/react-stripe-js` in `frontend/`. **Deliver and merge by Mon 7/12 midday.** | `components/payment/`, `app/payments/` | PAY-01, 02 |
| P1 | Notification bell with unread count, list and mark as read | `components/notifications/`, `app/notifications/` | GEN-01 |
| P2 | Payment and refund status views | `app/payments/[id]/` | PAY-03 |
| P2 | Admin bookings list with filters (provider, status, date) and pagination | `app/admin/bookings/` | ACC-17 |
| P3 | **Bonus to finish — BON-01 admin analytics (backend + UI).** Admin-only endpoint for bookings and revenue per provider over a selected period (revenue net of refunds, documented in Swagger) and the dashboard | `backend/src/admin`, `app/admin/analytics/` | BON-01 |

### Amina: hotel booking and reviews

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Room selection with guest assignment per room, booking summary, policy acceptance, hold countdown, then Ziad's payment step. **Waits on:** Ziad's `<PaymentStep>` + Stripe install | `app/hotels/book/` | HTL-16, 17, 18, PAY-02 |
| P1 | My hotel bookings (Upcoming, Past, Cancelled); booking details; cancel flow with refund preview and confirmation | `app/hotels/bookings/` | HTL-20, 21 |
| P2 | Review form (rating and text) and review list on completed stays. **Waits on:** Ahmed's `<ReportButton>` for the report action | `app/hotels/bookings/[id]/review/` | HTL-23, 24 |
| P3 | Hotel moderator replies to reviews — UI | `app/hotel-moderator/reviews/` | HTL-26 |

### Ahmed Ismail: blog, admin reports, public itineraries

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | **Others wait on this:** reusable `<ReportButton type id />` for posts, comments, reviews and itineraries. **Deliver by Mon 7/12** (Amina and Noureldin need it) | `components/report/` | GEN-09 |
| P1 | Blog listing and search (dynamic SSR), published post page (ISR plus metadata), author page (ISR), tag pages | `app/blog/` | BLG-02, 08, 09, 12 |
| P1 | Post editor with drafts (create, edit, publish, delete, tags, images) | `app/blog/new/`, `app/blog/mine/` | BLG-01, 03, 04, 10 |
| P1 | Public itinerary search (dynamic SSR) and detail page (ISR plus metadata), with the clone button *(moved from Noureldin)* | `app/itineraries/public/` | ITN-21 |
| P2 | Likes and comments (client components) | `app/blog/` | BLG-05, 06, 07 |
| P2 | Admin reports queue (dismiss, hide, delete) | `app/admin/reports/` | GEN-09, GEN-10 |
| P3 | Attach one of your public itineraries to a post (picker in the editor, summary card on the post page) — UI | `app/blog/` | BLG-13 |

### Noureldin: hotel search and hotel moderator reservations

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Hotel search and results: city or country, dates, guests, rooms, price filter and sort (dynamic SSR) | `app/hotels/` | HTL-11, 12 |
| P1 | Hotel details page: profile, photos, amenities, policy, reviews, available rooms for the searched dates | `app/hotels/[id]/` | HTL-02, 15, 24 |
| P2 | Hotel moderator reservations view (guest, dates, status) | `app/hotel-moderator/reservations/` | HTL-22 |
| P2 | **Habashi waits on this:** hotel-suggestions component for a city group, which Habashi mounts in the editor. **Deliver by Tue 8/12.** | `components/hotels/` | ITN-25 |
| P3 | Download-as-PDF button on itinerary pages — UI | `app/itineraries/` | ITN-28 |

### Abdelrahman: hotel moderator dashboard

| P | Task | Route folder | Requirements |
|---|---|---|---|
| P1 | Hotel profile and photos; rooms (create, edit, deactivate with confirmation) | `app/hotel-moderator/` | HTL-01, 03, 05 |
| P1 | Availability and blocked dates | `app/hotel-moderator/availability/` | HTL-04, 06 |
| P2 | Per-room status calendar; check-in and check-out times; cancellation tiers | `app/hotel-moderator/` | HTL-08, 09, 10 |

---

## 6. All bonuses (complete list)

Eight bonuses have a finished, merged backend and need only their UI. Three still need backend work and are assigned to Ziad, Yahia and Habashi to finish. Cloud deployment is handled last (section 7). Nobody starts bonus work until their own P1 and P2 are merged; anything not merged by the Wed 9/12 freeze is dropped.

| Bonus | Backend status | What is left | Owner | Priority |
|---|---|---|---|---|
| ACC-02 email verification | Done | Frontend done (page, resend). Not enforced by default: section 10 lists what to set before claiming it | Habashi | P3 |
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

## 7. Cloud deployment — the very last thing

Deployment is done **only after everything else is finished, verified and merged into `main`**, and only if time allows. It is not scheduled into the build days above and it blocks no one.

- The go/no-go date in the original plan (Sat 5/12) has passed with no rehearsal, so deployment is now a judgement call by Habashi after the 11/12 submission is safe on `main`.
- If attempted: deploy the backend (Render, Railway or Fly.io) and the frontend (Vercel), set environment variables in the dashboards only (table below), connect to Atlas, seed once, register the Stripe webhook for the deployed backend and test one payment (Ziad).
- **Warning:** with the deployment bonus, only the deployed version is graded, so a broken deployment would also cost mandatory marks. Do not opt in unless the deployed app passes the full all-roles walkthrough. If it cannot be made to pass, do not apply for this bonus.
- Owner: Habashi (with Ziad for Stripe).

Settings that differ from local development:

| Where | Variable | Value | If it is wrong |
|---|---|---|---|
| Frontend | `BACKEND_URL` | Origin of the backend, no `/api`, e.g. `https://safar-api.example.com`. Set it for the build **and** at run time | Login succeeds and then every private page returns to login |
| Frontend | `NEXT_PUBLIC_API_URL` | `/api` (the browser stays on the frontend's origin) | Same as above |
| Backend | `NODE_ENV` | `production` | No HSTS header; emails with links are written to the log |
| Backend | `FRONTEND_URL` | Exact origin of the frontend, `https`, no path | `403 ORIGIN_NOT_ALLOWED` on every change |
| Backend | `COOKIE_SECURE`, `COOKIE_SAMESITE`, `COOKIE_DOMAIN` | `true`, `lax`, unset | Cookies are dropped |
| Backend | `TRUST_PROXY` | Number of proxies in front of the backend: `true` (or `1`) for the host's own, `2` when the frontend host forwards `/api` as above | Too low: all visitors share one rate limit (10 logins a minute in total). Too high: a client can fake its address |
| Backend | `UPLOAD_DIR` | Folder on a persistent disk | Uploaded images disappear at the next deploy |
| Backend | `UPLOAD_PUBLIC_URL` | `https://<frontend>/uploads` (forwarded) or `https://<backend>/uploads` | Broken images |
| Backend | `SMTP_*`, `MAIL_FROM` | A real mail server; check that the host allows outgoing SMTP | Reset and verification emails never arrive |
| Backend | `STRIPE_WEBHOOK_SECRET` | The secret of the webhook registered for `https://<backend>/api/payments/webhook` | Bookings stay Pending Payment |

Check the rate limit after deploying: from two different networks, send 11 wrong
logins from the first; the second must still be able to log in.

## 8. Definition of done for every pull request

- Lint, `tsc` and `npm run build` pass in `frontend/`. CI is green.
- The page works as the role it is for; a different role or a guest is turned away (the backend enforces it, the UI shows a friendly message).
- Loading, error and empty states exist; destructive actions ask first; the layout works on a phone.
- Field-level errors from the backend are shown next to the field.
- `AI_PROMPTS.txt` has your entry, and you can explain every line you submit.

## 9. Look and feel — polish comes after the basics

Functionality first. We build every mandatory flow correctly — working, validated,
role-gated, with loading/error/empty states — on the shell's design tokens and
components, which already give a clean, consistent look. We do **not** stop to
hand-tune spacing, colours, animations or custom visuals while the basics are
unfinished.

Visual polish (refining the look, layout and overall design) is a deliberate
**last pass**, once all mandatory flows and the chosen bonuses are done, verified
and merged — and before (or alongside) the final walkthrough. Because everything
uses the shared tokens and `components/ui/*`, a later restyle is mostly changing
the tokens and the shared components in one place, not every page. Keep raw hex
and arbitrary values out of pages now so that stays true.

## 10. Email verification is optional (ACC-02)

**Decision (changed after the first version of this plan):** booking does not
require a verified email. The up-front blocks in the booking forms and the banner
under the nav were removed. The verification email, the `/verify-email` page and
the resend action stay.

**What works now** (`app/(auth)/verify-email/`): `/verify-email?token=…` is the
page the emailed link opens. It uses the link once, refreshes the session, and
handles an invalid, expired or used link by offering a new one.

**The switch.** With `EMAIL_VERIFICATION_REQUIRED=true` the backend refuses
`POST /flight-bookings/hold` and `POST /hotel-bookings` with `403
EMAIL_NOT_VERIFIED` until the email is verified, and the booking forms show that
message. It is off by default. To turn it on:
1. Set `EMAIL_VERIFICATION_REQUIRED=true` on the backend.
2. Configure a working SMTP server (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
   `SMTP_PASS`, `SMTP_SECURE`, `MAIL_FROM`). With no `SMTP_HOST` the email is only
   written to the backend log, which is useless for a grader.
3. Set `FRONTEND_URL` to the exact address of the frontend, because the link in
   the email is built from it.

**Before claiming the ACC-02 bonus:** turn the switch on, register a fresh user,
receive the real email, open the link and book. If that is not done, say in the
submission that verification is available but not enforced. Seeded users are
already verified.
