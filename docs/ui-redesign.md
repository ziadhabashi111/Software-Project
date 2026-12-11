# Frontend redesign: design and plan (GEN-04, GEN-14 to GEN-17)

Approved by Yahia Tarek on 2026-12-11, to start after `develop` was merged to `main`. This is the "last pass" that section 9 of `docs/milestone-2-plan.md` describes.

## Why

The site works but looks unfinished: the home page is a title and three buttons, the phone menu wraps onto several rows, and every page is the same white box. The goal is a site that looks professional, is pleasant to use on a phone, and has one interactive 3D idea that belongs to travel.

## What changes

| Part | Change |
|---|---|
| Home | The flight search is a boarding pass in 3D. It tilts with the pointer, and the airport codes flip like a departure board as you choose. Three objects below it (key card, day plan, postcard) lead to hotels, itineraries and the blog. |
| Colour | Petrol (brand), cool grey page, white tickets, and wayfinding yellow for the ticket stub, the main search action and the current page. |
| Type | B612 (made for Airbus cockpit displays) for headings, airport codes, times and prices. Figtree for text. Both self-hosted under the OFL, so a build needs no network. |
| Menu | One row on every screen. Below `lg` the links open from a Menu button. Personal links sit in an account menu. |
| Results | Flights look like tickets with a tear line. Hotel cards lead with the photo. |
| Shared pieces | Buttons press down, dialogs tip forward as they open, inputs are 44px tall and 16px on phones (no zoom on iOS). |
| Booking, admin and moderator pages | Same structure, new colours and type. They stay calm. |

## What does not change

Backend, API calls, sign-in, payments, request logic, routes, rendering strategies and packages. Home stays static: the airports load in the browser.

## Approaches considered

- **3D boarding pass in CSS (chosen).** Light, no package, and it is the search form itself.
- **Globe on a canvas.** Common on travel sites, heavy on phones, and no help with booking.
- **Three.js.** Ruled out: no new packages.

## Rules for the 3D

- Only `transform` and `opacity` move. Tilt runs only with a mouse or trackpad.
- The ticket lies flat while someone fills it in, so fields are easy to hit and text is sharp.
- With reduced motion set, nothing tilts, flips or slides.
- The flipping codes are decoration for screen readers; the real controls are labelled fields.

## Plan

1. **Foundations:** tokens, fonts and base styles in `app/globals.css`, `app/layout.tsx`; `components/ui/button-styles.ts`; restyle `components/ui/*`.
2. **Shell:** `components/nav/SiteNav.tsx` (phone menu, account menu), `SiteFooter.tsx`, skip link.
3. **Home:** `components/home/BoardingPass.tsx`, `FlapCode.tsx`, `TripObjects.tsx`, `app/page.tsx`.
4. **Results:** `FlightCard`, `FlightResults`, `HotelCard`, `HotelPhotos`, blog and itinerary cards, search forms.
5. **Fixes from the audit:** doubled headings on the itinerary page, unlabelled file fields.
6. **Checks:** lint, `tsc`, `check-rules`, build, then every role at 375, 768 and 1280 pixels with no sideways scroll and no console errors.

What could go wrong, and is checked by hand: the airport list fails to load; both airports are the same; a very long name in the menu; a keyboard-only visitor in the menus; reduced motion.
