# ePath

Web GIS EV Road-Trip Planner using Angular, Node.js, PostgreSQL (PostGIS), ArcGIS Maps SDK, and Open-Meteo API.

**Milestone 1 (setup):** a working skeleton — a map showing EV charging stations in Romania. No routing, weather or authentication yet.

## Structure

```
/frontend   Angular + @arcgis/core
/backend    Node.js + Express (TypeScript)
/db         SQL migrations (Supabase PostgreSQL + PostGIS)
```

## Mandatory convention

Coordinates are **always `[lon, lat]`** everywhere (API, DB, frontend). API parameters are named `lon` and `lat`, in that order.

## Configuration (environment variables)

Keys are never committed to Git. `.env*` files are ignored; only `.env.example` files are committed.

| Variable | Where | Description |
|---|---|---|
| `DATABASE_URL` | backend | Postgres connection string (Supabase) |
| `OCM_API_KEY` | backend | Open Charge Map API key |
| `ARCGIS_API_KEY` | backend + frontend | ArcGIS API key (basemaps, routing, elevation) |
| `PORT` | backend | Server port (default 3000) |
| `CORS_ORIGIN` | backend | Allowed CORS origin (default `http://localhost:4200`) |

```bash
cp backend/.env.example backend/.env   # then fill in the values
```

## Running

### Backend

```bash
cd backend
npm install
cp .env.example .env        # fill in the values
npm run dev                 # http://localhost:3000
```

- `GET /health` — checks the API and the database.
- `GET /api/stations?lon=26.1&lat=44.43&radius_km=20` — stations within a radius (PostGIS `ST_DWithin`).

The Express app is exported from `src/app.ts` (no `listen`) and re-exported from `src/index.ts` for Cloud Functions; `src/server.ts` is the only entry that calls `listen`.

### Import charging stations (Open Charge Map, Romania)

```bash
cd backend
npm run import-stations
```

Idempotent: stations are upserted by Open Charge Map id. Operator and connector names are resolved from the OCM reference data (the `compact` response only contains ids).

## Assumptions

- The backend connects directly to Postgres (`postgres` role), so RLS does not block it.
- The Supabase direct host (`db.<ref>.supabase.co`) is IPv6-only, so `DATABASE_URL` uses the Session pooler (IPv4).
- `GET /api/stations` defaults to `radius_km=50` and returns at most 2000 stations, nearest first.
- Stations come from Open Charge Map (Romania) and are stored in PostGIS, because the public Esri Feature Service does not cover Romania.
