# Yard Dispatch System

Dispatch and fleet software for a yard in Toronto that rents out garbage bins and delivers brick, sand and stone. Dispatchers plan the day on a drag-and-drop board, drivers run their route from a phone app, and the office can see where every truck is and where the day's time went.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Python](https://img.shields.io/badge/OR--Tools-3776AB?logo=python&logoColor=white)
![Railway](https://img.shields.io/badge/Railway-0B0D0E?logo=railway&logoColor=white)

![Dispatch board](docs/screenshots/dispatch-board.jpg)

- [What it does](#what-it-does)
- [How a day runs](#how-a-day-runs)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Deployment](#deployment)

## What it does

### Dispatch board

Unassigned orders sit on the left, split into AM and PM. Drag one onto a driver and it goes into their day in that spot. Each driver row is the whole day in order: grab a bin at the yard, deliver, swap, dump run, pickup. Finished stops turn green, and manual stops (a dump run, a yard pickup) can be dropped in between orders. The board listens to Supabase Realtime, so when a driver finishes a stop it shows up without a refresh, and the driver's phone picks up changes within a minute.

### Live fleet map

![Fleet map](docs/screenshots/fleet-map.jpg)

Truck positions come from the Samsara GPS API every 30 seconds. Each truck is labelled with its driver and next stop, and the list on the left shows what every driver is doing now. ETAs for the rest of a driver's route come from the Google Routes API and are saved, so they can be compared with when the stop was actually finished.

### Driver app

<p>
  <img src="docs/screenshots/driver-route.png" width="300" alt="Driver route">
  <img src="docs/screenshots/driver-step.png" width="300" alt="Driver step">
</p>

A PWA the drivers install on their phone, in Chinese or English. It shows today's route with the current stop on top. Inside a stop they can open Google Maps navigation, call the customer, take a photo of the bin, enter the bin number and mark it done. Dump and supplier tickets are photographed too, and Google Vision OCR pulls the ticket number and weight off them.

There's also a one-tap status button for the things that eat a driver's day: stuck in traffic, waiting on a customer, waiting for someone to move a car, lunch.

### Driver monitoring

![Driver monitoring](docs/screenshots/driver-reports.jpg)

Every stop that finished later than its ETA, or ran 15+ minutes over the rough estimate, gets logged. The page ranks the sites where that keeps happening and shows each driver's day as a timeline of finished stops and status taps, so "why was Ben late at 10:10" has an answer (Hwy 404).

### Also in here

- **Brick and material loads:** a Python OR-Tools solver packs pallets onto trucks and orders the drops around time windows and priorities, so trucks leave full instead of just taking the shortest path
- **Bin tracking:** which bins are still out at customer sites, how long they've been there, and the full history of every bin
- **Order import:** rows pasted from the old dispatch spreadsheet are turned into clean orders by an LLM
- **Concrete and materials:** concrete orders plus cement, sand and stone stock, with a forecast from upcoming orders
- **Users and audit log:** admin, dispatcher and driver roles, and a log of who changed what

## How a day runs

1. The office takes an order (delivery, pickup, swap or material) and it lands in the unassigned column.
2. A dispatcher drags it onto a driver. That creates a dispatch assignment and a job step in the driver's timeline.
3. The driver works through the steps on the phone. Each finished step stores a photo, the bin number and the ticket, and updates the bin's location.
4. The board updates live as steps are finished, and the map follows the trucks.
5. At the end of the day, the monitoring page shows where the time went.

The core tables are `orders`, `dispatch_assignments`, `job_steps` (the driver's ordered timeline, mixing order stops and manual stops), `bins`, `vehicles` and `profiles`. The full schema is in [`supabase/migrations`](supabase/migrations).

## Architecture

```mermaid
flowchart LR
    Office["Dispatcher web app"] --> Server
    Phone["Driver PWA"] --> Server
    Server["TanStack Start server<br/>(Node, Docker on Railway)"] --> DB[("Supabase<br/>Postgres · Auth · Storage · Realtime")]
    DB -- realtime updates --> Office
    Phone --> DB
    Server --> Samsara["Samsara API<br/>truck GPS"]
    Server --> Routes["Google Routes API<br/>ETAs"]
    Server --> Vision["Google Vision<br/>ticket OCR"]
    Server --> LLM["LLM<br/>spreadsheet import"]
    Server --> Solver["Python OR-Tools<br/>load planning"]
```

API keys for Samsara, Google and the LLM stay on the server; the browser only gets the Supabase publishable key.

## Tech stack

| Area | Used |
|---|---|
| Frontend | React 19, TypeScript, TanStack Router / Query, Tailwind CSS, shadcn/ui (Radix), dnd-kit |
| Server | TanStack Start server functions, Node |
| Database | Supabase (Postgres, row-level security, auth, storage for photos, realtime) |
| Maps and GPS | Google Maps JavaScript API, Google Routes API, Samsara API |
| OCR and AI | Google Cloud Vision, an OpenAI-compatible LLM endpoint |
| Optimization | Python, Google OR-Tools |
| Hosting | Docker on Railway |

## Getting started

You need Node 22, Python 3 with `ortools` (`pip install ortools`) and a Supabase project.

```bash
git clone https://github.com/3HuaSha/dispatch-system.git
cd dispatch-system
cp .env.example .env
npm install
```

Fill in `.env`:

| Variable | What it's for |
|---|---|
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Supabase project, used on the server |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin actions like creating driver accounts (server only) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Same project, used in the browser |
| `VITE_GOOGLE_MAPS_API_KEY`, `GOOGLE_MAPS_API_KEY` | Map in the browser, routes and ETAs on the server |
| `VITE_SAMSARA_TOKEN` | Truck GPS (read on the server) |
| `GOOGLE_CLOUD_VISION_API_KEY` | Ticket OCR |
| `AI_KEY`, `AI_BASE_URL`, `AI_MODEL` | Spreadsheet import |
| `VITE_DEMO_DATE` | Day the app opens on (defaults to `2026-06-02`) |
| `PYTHON_BIN` | Python used for the OR-Tools solver |

Set up the database by running the migrations in [`supabase/migrations`](supabase/migrations) against your project (`supabase db push`, or paste them into the SQL editor in order). Then:

```bash
npm run dev
```

Create a user in Supabase Auth and give it the `admin` role in `user_roles` to sign in to the office side at `/staff/login`. Drivers sign in at `/driver/login`.

Samsara, Vision and the LLM are optional. Without them the app still runs; you just don't get truck positions, OCR or the import.

## Project structure

```
src/
  routes/        file-based routes (_staff.* for the office, driver.* for the phone app)
  pages/         page components: dispatch board, fleet map, orders, bins, reports...
  components/    map widget, dispatch board pieces, order dialogs, shadcn/ui
  actions/       server functions: Samsara, route matrix, brick optimizer, users
  hooks/         shared data hooks (useDispatchData, current user, PWA)
  lib/           ETA calculation, route cache, business rules
server/          Node endpoints for ticket OCR and spreadsheet import
scripts/         brick_ortools_optimizer.py
supabase/        database migrations
public/          PWA manifest, service worker, icons
```

## Deployment

The repo deploys to Railway with the included `Dockerfile`: a build stage compiles the app, and the runtime image has Node plus Python and OR-Tools for the solver. Set the same variables as in `.env` on the Railway service. The `VITE_*` ones are needed at build time, so redeploy after changing them.

```bash
npm run build
npm start
```

---

The screenshots use made-up drivers, trucks and customers.
