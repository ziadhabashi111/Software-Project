# Evaluation data (GEN-12)

One command creates the **Seed List** of the final evaluation guide for a given evaluation date D. Bookings go through the real API and are paid with real Stripe **test** cards, so they appear in the Stripe dashboard. Only things that must lie in the past (a departed flight, finished stays, expired holds) are moved there directly in the database.

Run everything in `backend/`. The database is the one in `MONGODB_URI`.

## Once, before the evaluation day

1. Fill in `backend/.env` (see the README). The seed needs `MONGODB_URI`, `JWT_SECRET` and `STRIPE_SECRET_KEY` (`sk_test_...`).
2. Choose one password for all seeded accounts and set it in the terminal (8 to 60 characters, a letter and a digit). Nothing is shown while you type:

   ```bash
   read -s SEED_PASSWORD && export SEED_PASSWORD
   ```

3. Load the reference data, then look at which database you are about to change. The second command changes nothing: it prints the database name and stops.

   ```bash
   npm run seed
   npm run seed:evaluation -- seed --date 2026-12-17
   ```

4. Seed it, with the name it printed:

   ```bash
   npm run seed:evaluation -- seed --date 2026-12-17 --confirm <database name>
   ```

5. Build and start the frontend after seeding, and keep the build output (`BUILD` in the Seed List): `npm run build | tee build-output.txt` in `frontend/`.

Keep the laptop awake and plugged in while it runs.

Running `seed` again first removes the old evaluation data, so it also restores everything after a rehearsal.

## Right before your slot

```bash
npm run seed:evaluation -- reapply --confirm <database name>
```

| Item | Lasts | How to show it |
|---|---|---|
| U4, locked account | 15 minutes | Sign in as `u4@eval.example.com` |
| HOLD-F5, unpaid hold on F5 | 10 minutes | M1 sees it in the bookings of flight E1105 |
| S1, session idle for over 30 minutes | until it is used | `curl -H "Cookie: $(cat evaluation-output/s1-cookie.txt)" http://localhost:3000/api/users/me` answers 401 "Session expired" |

S1 only works with a backend that has the same `JWT_SECRET` as the seed.

## What you get

`backend/evaluation-output/` (ignored by Git):

- `manifest.md`: every Seed ID with its record id, and the local and UTC times of each flight (F7 is the time zone flight).
- `files/`: `valid.jpg`, `valid.png`, `doc.pdf`, `big.jpg` (over 5 MB), six images and an airline logo.
- `s1-cookie.txt`: the idle session.

| Who | Email | Use |
|---|---|---|
| Admin | `a1@eval.example.com` | |
| Travellers | `u1` to `u7@eval.example.com` | U1 main, U2 second, U3 suspended, U4 locked, U5 to deactivate, U6 to suspend, U7 to reset |
| Airline moderators | `m1`, `m2`, `m5` | AL1, AL2, AL4 |
| Hotel moderators | `m3`, `m4`, `m6` | H1, H2, H4 |
| More travellers | `t1` to `t10` | Wrote the posts P4 to P13 and the reviews |
| Created live | `new-mod`, `new-user` | Not seeded. Keep these addresses, so the reset removes them |

For the airline and hotel created live (AL3, H3), use the names in `manifest.md` for the same reason.

## Exchange rate failure (FXF)

Stop the backend, make the cached rates one day old, then start it with calls to the rates API blocked. Budgets then use yesterday's rates and say they are out of date. Restart normally afterwards.

```bash
npm run seed:evaluation -- fx-stale --confirm <database name>
NODE_OPTIONS="-r ./dist/seed/evaluation/fx-off.js" npm run start:prod
```

## Deployed site

The deployment bonus means the evaluation runs on the deployed site, so seed **its** database:

1. In a terminal in `backend/`, set the values of the deployed backend (copy them from its host's settings). Use `read -s NAME && export NAME` for each, so nothing shows on the screen: `MONGODB_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `FXRATES_API_KEY` and your own `SEED_PASSWORD`.
2. Add `--site` with the address of the frontend. The seeded photos then come from `frontend/public/evaluation/`, which the deployed frontend serves, instead of from your laptop:

   ```bash
   npm run seed:evaluation -- seed --date 2026-12-17 --site https://your-site.vercel.app --confirm <database name>
   ```

3. Run `reapply` the same way right before the slot. Check S1 with the deployed address in place of `http://localhost:3000`.
4. For the exchange rate failure, run `fx-stale`, then change the backend's start command to `node -r ./dist/seed/evaluation/fx-off.js dist/main` and redeploy. Change it back afterwards. The backend must run a version that contains this file.

On a host with a temporary disk (Render's free plan), photos uploaded by hand are lost when the backend restarts or sleeps. Open the site a few minutes before the slot, because a sleeping backend takes up to a minute to answer.

## Removing the data

```bash
npm run seed:evaluation -- reset --confirm <database name>
```

This deletes the seeded accounts, airlines and hotels and everything that belongs to them, including bookings that other accounts made on the seeded flights and hotels. Other records stay.

## Differences from the guide

- **Luxor is not in our official dataset** (8 cities), and the guide forbids invented cities. F1, F2, H4 and I1 therefore use Dubai (`DXB`). If the course publishes a dataset with Luxor, replace the CSV files, run `npm run seed`, and seed again: the script then uses Luxor by itself.
- **The platform currency is USD**, not EGP. Prices have the numbers of the guide (1,000, 2,000 and so on) in USD. The budgets of I4 and I5 are in EGP as asked.
- Refunds follow the date: cancelling FB3 or HB4 pays back 50% on D, but 100% a week earlier.
