# RiderSaib Lite

The Only App You Need.

I built RiderSaib Lite as a working prototype for hyperlocal delivery operations in Bengaluru (Koramangala, HSR Layout, and Indiranagar). On one side, delivery riders track pickup wait times at restaurant gates, see how much unpaid waiting costs them in rupees, and compare offers across Swiggy, Zomato, Zepto, Blinkit, and Rapido. On the other side, dark-store managers post surge shifts and fill empty slots from available riders in the zone.

## What is real vs simulated

- **Real:** Next.js App Router frontend and API routes, Zod input validation, signed `httpOnly` cookie sessions (`jose`), Postgres schema and queries in Supabase, live WebSocket updates via Supabase Realtime, OpenStreetMap tiles with Leaflet markers, and client-persisted pickup wait timers.
- **Simulated:** Phone OTP login (accepts `1234` with no SMS gateway), all restaurant names, wait logs, rider profiles, and dark-store shift data from `scripts/seed.ts`, plus the background traffic/wait stream in `scripts/simulate.ts`. There is no integration with Swiggy, Zomato, Zepto, Blinkit, or Rapido APIs, and no real payout or KYC flow.

## Screenshots

### Landing page
![Landing page](docs/screenshots/landing.png)

### Rider zone pulse
![Rider zone pulse](docs/screenshots/rider-zone-pulse.png)

### Store ops console
![Store ops console](docs/screenshots/store-dashboard.png)

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser / PWA"]
    R["Rider app (/rider/*)"]
    S["Store ops (/store)"]
  end

  subgraph NextServer["Next.js App Router"]
    AUTH["Mock OTP cookie auth (jose)"]
    API["Zod-validated API routes"]
  end

  subgraph Supabase["Supabase"]
    PG["Postgres tables"]
    RT["Realtime (zone_reports, shift_requests, shift_responses)"]
  end

  SIM["Simulator (scripts/simulate.ts)"]

  R -->|HTTPS JSON| API
  S -->|HTTPS JSON| API
  API -->|JWT cookie| AUTH
  API -->|Service role key| PG
  SIM -->|Service role key| PG
  PG --> RT
  RT -->|WebSocket| R
  RT -->|WebSocket| S
```

## Environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase keys:

```bash
cp .env.example .env.local
```

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon key (used in the browser for Realtime subscriptions).
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only Supabase service role key (used in API routes and scripts, never sent to the client).
- `AUTH_SECRET`: Secret string (32+ chars) for signing the `httpOnly` session cookie.

## How to run it

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run `supabase/migrations/0001_init.sql` in the Supabase SQL Editor (or via `npx supabase link` and `npm run db:migrate`).
3. Seed Bengaluru zones, 25 kitchens, 3 dark stores, 60 riders, and 2 hours of recent reports:
   ```bash
   npm run seed
   ```
4. Start the web app and the live simulator in two terminals:
   ```bash
   npm run dev
   ```
   ```bash
   npm run simulate
   ```
5. Run checks and unit tests:
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```

## Tradeoffs I made and known limits

- **Mock OTP and disabled RLS:** Rather than wiring Supabase Phone Auth, I used a signed `jose` cookie (`1234` demo OTP) and disabled Row-Level Security on the demo tables in `0001_init.sql`. Every write still passes through server-side API routes that check the session cookie, validate with Zod, and use the server-only service role key.
- **Estimated travel speed:** Effective `₹/min` uses a fixed `3 min/km` (~20 km/h) Bengaluru ride speed plus expected wait time rather than live route traffic APIs.
- **Unpaid wait fallback rate:** Weekly wait loss uses the rider's average earning rate from `orders_log`, falling back to `₹4/min` when no orders exist.
- **Single-city seed scope:** Only Koramangala, HSR Layout, and Indiranagar coordinates are seeded.

## 60 to 90 second demo script

1. Open `/` and click **Open rider app** -> click **Login as demo rider** (`Arjun Kumar`, `+91 98765 43210`).
2. On `/rider`, point out the Leaflet map markers colored by trailing 60-minute average wait time. With `npm run simulate` running, wait 3 to 6 seconds for a live toast and a new report sliding into **Zone feed**.
3. Tap **Report wait or traffic**, choose a kitchen, tap **20 min**, and confirm the marker and feed update.
4. Open **Wait** (`/rider/timer`), note the weekly rupees lost figure, tap **Start timer**, wait a few seconds, and tap **Picked up, save wait**.
5. Open **Orders** (`/rider/orders`) to show the highest `₹/min` order highlighted with **Take this first**.
6. Tap **Switch** in the header, click **Login as demo store manager** (`Priya Nair`, `/store`).
7. Post a new shift request (e.g. Koramangala, 4 riders, `₹175/hr`), click **Invite top 4**, and watch the shift fill bar climb as riders accept.

## Assumptions & what I'd build next

Note: This is my interpretation of RiderSaib's public posts, not insider knowledge.

What I would build next for production:
- Real SMS or WhatsApp OTP auth mapped to Supabase Auth JWTs with strict per-user and per-store RLS policies.
- Automatic arrival and pickup detection using background geofences around restaurant and store gates so riders do not have to tap manually.
- Android accessibility/notification parsing (with explicit rider consent) to capture incoming Swiggy, Zomato, Zepto, Blinkit, and Rapido offers into the `₹/min` queue automatically.
- Store attendance check-in, weekly payout reconciliation, and cancellation penalties for dark-store shifts.
