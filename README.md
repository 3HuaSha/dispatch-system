# Yard Dispatch System

Dispatch software for a yard that rents out garbage bins and delivers brick, sand and stone around Toronto. Dispatchers plan the day on a board, drivers work from a phone app, and the office can see where every truck is and where time went.

![Dispatch board](docs/screenshots/dispatch-board.png)

## Dispatch board

Unassigned orders sit on the left, split into AM and PM. Drag one onto a driver to put it in their day. Each driver row is the day in order: pick up a bin at the yard, deliver, swap, go to the dump, and so on. Done steps go green, and manual stops like a dump run can be dropped in between orders.

## Fleet map

![Fleet map](docs/screenshots/fleet-map.png)

Trucks come from Samsara GPS. Next to each truck is its driver and next stop, and the list on the left shows what every driver is doing right now. ETAs are worked out with the Google Routes API and saved, so the office can compare later.

## Driver app

<p>
  <img src="docs/screenshots/driver-route.png" width="300" alt="Driver route">
  <img src="docs/screenshots/driver-step.png" width="300" alt="Driver step">
</p>

Drivers open it on their phone and install it like an app. They see today's route with the current stop on top, tap into a stop to navigate there or call the customer, take a photo of the bin, enter the bin number, and mark it done. It switches between Chinese and English.

## Driver supervision

![Driver supervision](docs/screenshots/driver-reports.png)

Drivers tap a button when they're stuck in traffic, waiting on a customer, or waiting for someone to move a car. That goes on a timeline next to their finished stops. Any stop that ran past its ETA shows up in a ranking, so you can see which sites keep eating time.

## Also in here

- **Ticket OCR:** reads ticket number and weight off dump and supplier tickets with Google Vision
- **Brick loads:** a Python OR-Tools helper packs pallets onto trucks and orders the drops by time window, so trucks leave full
- **Bin tracking:** which bins are still out at customers, and the full history of each one
- **Concrete and materials:** concrete orders plus cement, sand and stone stock, with a forecast from upcoming orders

## Stack

React, TypeScript, TanStack Start / Router / Query, Supabase (Postgres, auth, storage, realtime), Google Maps, Samsara API, Google Vision, Python OR-Tools, deployed on Railway with Docker.

## Running it

```bash
cp .env.example .env   # fill in Supabase, Google Maps and Samsara keys
npm install
npm run dev
```

The database schema is in `supabase/migrations`. The app opens on 2026-06-02 by default so there's always a full demo day to look at; set `VITE_DEMO_DATE` to change it.

The screenshots use made-up drivers, trucks and customers.
