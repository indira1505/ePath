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

_To be completed as the backend, the import script and the frontend are added._

## Assumptions

- The backend connects directly to Postgres (`postgres` role), so RLS does not block it.
- Stations come from Open Charge Map (Romania) and are stored in PostGIS, because the public Esri Feature Service does not cover Romania.
