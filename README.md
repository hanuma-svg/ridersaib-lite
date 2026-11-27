# RiderSaib Lite — The Only App You Need

A full-stack demo prototype for a two-sided hyperlocal logistics platform in **Bengaluru** (`Koramangala`, `HSR Layout`, `Indiranagar`), built with Next.js (App Router), TypeScript, Tailwind CSS, Leaflet/OpenStreetMap, and Supabase (Postgres + Realtime).

---

## Overview

- **Rider Side (`/rider/*`, mobile-first PWA):**
  - **Zone Pulse (`/rider`):** Live OpenStreetMap/Leaflet map of restaurants color-coded by trailing 60-minute average wait time (`<10m` green, `10–19m` amber, `20+m` red), a one-tap floating report sheet (`10/20/30+ min wait`, `Heavy Traffic`, `High Demand`), and real-time feed + toast alerts.
  - **Unpaid Wait Timer (`/rider/timer`):** Pick a restaurant & app, tap **Arrived**, watch the running timer, and tap **Picked Up** to log unpaid wait time. Calculates weekly wait loss (`"This week you waited X min, which is about ₹Y lost"`) from logged orders (with `₹4/min` fallback).
  - **Multi-App Order Queue (`/rider/orders`):** Log orders across Swiggy, Zomato, Zepto, Blinkit, and Rapido and rank them by `effective ₹/min = payout ÷ (estimated ride time + expected wait)` with a **Take this first** highlight.
  - **Shift Invitations (`/rider/shifts`) & Profile (`/rider/profile`):** Receive live dark-store shift invitations, accept/decline in one tap, and toggle zone availability.

- **B2B Dark Store Side (`/store`, desktop dashboard):**
  - Header KPIs: **Active Shift Requests**, **Slots Filled %**, **Vacancy %**, and **Available Riders in Zone**.
  - Zod-validated **Create Shift Request** form.
  - Rule-based **Rider Pool** ranked by `rating DESC, tenure_months DESC`, with a one-click **Invite top N** button.
  - **Live Fill-Rate Progress Bars** updating in real time via Supabase Realtime as riders or the simulator accept shifts.

---

## Screenshots

### Landing Page
![Landing Page](docs/screenshots/landing.png)

### Rider Zone Pulse (Leaflet Map & Live Feed)
![Rider Zone Pulse](docs/screenshots/rider-zone-pulse.png)

### Dark Store Dashboard (KPIs, Shift Dispatch & Live Fill Rates)
![Dark Store Dashboard](docs/screenshots/store-dashboard.png)

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser / PWA"]
    R["Rider App (/rider/*)"]
    S["Store Dashboard (/store)"]
  end

  subgraph NextServer["Next.js App Router (Vercel)"]
    AUTH["Mock OTP Auth (jose httpOnly cookie)"]
    API["API Route Handlers (Zod-validated)"]
  end

  subgraph Supabase["Supabase"]
    PG["Postgres (zones, users, restaurants, stores, reports, wait_logs, orders_log, shifts)"]
    RT["Supabase Realtime (zone_reports, shift_requests, shift_responses)"]
  end

  SIM["Live Simulator (scripts/simulate.ts)"]

  R -->|HTTPS JSON| API
  S -->|HTTPS JSON| API
  API -->|JWT Cookie| AUTH
  API -->|Service Role Key| PG
  SIM -->|Service Role Key| PG
  PG --> RT
  RT -->|WebSocket| R
  RT -->|WebSocket| S
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

| Variable | Visibility | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key (used for browser Realtime subscriptions) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Supabase service role key (never exposed to browser) |
| `AUTH_SECRET` | **Server-only** | Secret string (32+ chars) for signing the `httpOnly` `jose` session cookie |

---

## Setup Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Apply database schema**
   Run `supabase/migrations/0001_init.sql` in your Supabase SQL Editor, or push via CLI:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npm run db:migrate
   ```
   > **RLS Note:** For this demo prototype, Row-Level Security (RLS) is explicitly disabled on the demo tables in `0001_init.sql` because authentication uses a custom mock-OTP `jose` cookie rather than Supabase Auth JWTs. All mutations are enforced server-side in Zod-validated Next.js API routes using the server-only `SUPABASE_SERVICE_ROLE_KEY`.

3. **Seed Bengaluru demo data**
   ```bash
   npm run seed
   ```
   This seeds 3 Bengaluru zones, 25 restaurants, 3 dark stores, 60 zone riders, 2 demo logins, 2 hours of historical `zone_reports` & `wait_logs`, sample orders, and initial shift requests.

4. **Run the app & live simulator**
   In terminal 1:
   ```bash
   npm run dev
   ```
   In terminal 2:
   ```bash
   npm run simulate
   ```

5. **Run checks & tests**
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```

---

## 60–90 Second Demo Script

1. **Landing & Auth (0:00–0:15):**
   - Open `/` — show the two entry cards (**I'm a Rider** and **I'm a Dark Store**).
   - Click **I'm a Rider** -> on `/login`, note the **Demo Mode** banner and click **Login as demo rider** (`Arjun Kumar`, `+919876543210`).
2. **Live Zone Pulse (0:15–0:35):**
   - On `/rider`, point out the Leaflet map centered on **Koramangala** with green/amber/red restaurant wait markers.
   - Ensure `npm run simulate` is running: within 3–6 seconds, a toast alert pops up and a new report appears at the top of the **Live Zone Feed**.
   - Tap the floating **Report Pulse** button, pick a restaurant, tap **20 min wait**, and show the marker/feed updating live.
3. **Wait Timer & Order Math (0:35–0:55):**
   - Tap **Wait** in the bottom nav (`/rider/timer`): show the `"This week you waited X min, which is about ₹Y lost"` card, tap **Arrived at Pickup**, then **Picked Up**.
   - Tap **Orders** (`/rider/orders`): show logged multi-app orders ranked by **effective ₹/min** with the **Take this first** badge.
4. **Dark Store Shift Staffing & Live Fill (0:55–1:30):**
   - Click **Switch** -> click **Login as demo store manager** (`Priya Nair`, `/store`).
   - Show the 4 KPI cards (**Active Shift Requests**, **Slots Filled %**, **Vacancy %**, **Available Riders in Zone**).
   - Fill out **Post New Shift Request** (e.g., `Koramangala`, `4` riders, `₹180/hr`) and click **Create Shift Request**.
   - Click **Invite top 4** on the new shift card (or from the **Ranked Zone Rider Pool** table).
   - Watch the **Filled: X/4** progress bar climb in real time as the simulator (or the Demo Rider in a second tab at `/rider/shifts`) accepts the invitation!

---

## Assumptions & What I'd Build Next

> *Note: This prototype is my interpretation of RiderSaib's public posts and problem space—not insider knowledge.*

### Key Assumptions
- **Mock Auth & No RLS:** Used a signed `httpOnly` cookie (`jose`) with mock OTP `1234` and disabled RLS so the demo works out of the box without SMS providers or Supabase Auth phone verification.
- **Estimated Ride Speed:** Assumed `20 km/h` (`3 min/km`) average Bengaluru urban delivery speed for the effective `₹/min` calculation, and `₹4/min` fallback when a rider has zero logged orders.
- **Rule-Based Dispatch:** Rider pool ranking sorts purely by `available = true`, `rating DESC`, `tenure_months DESC`, and `verified`.

### What I'd Build Next
- Real WhatsApp / SMS OTP auth (MSG91 / Twilio) mapped to Supabase Auth JWTs + strict per-tenant RLS policies.
- Live GPS background tracking (with battery-aware geofencing around restaurants to auto-start/stop the Unpaid Wait Timer).
- OCR / Notification-listener ingestion for multi-app order offers so riders don't type payouts manually.
- Dark store shift attendance check-in, payout ledger exports, and automated reliability scoring.
