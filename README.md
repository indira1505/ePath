# ePath

Web GIS EV Road-Trip Planner using Angular, Node.js, PostgreSQL (PostGIS), ArcGIS Maps SDK, and Open-Meteo API.

**Milestone 1 (setup):** a working skeleton — a map showing EV charging stations in Romania. No routing, weather or authentication yet.

## Structure

```
/frontend   Angular + @arcgis/core
/backend    Node.js + Express (TypeScript)
/db         SQL migrations (Supabase PostgreSQL + PostGIS), see db/README.md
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
| `JWT_SECRET` | backend | Secret for signing login tokens (long random string) |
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
- `POST /api/auth/register` `{ email, password, full_name }` — creates an account (bcrypt hash), returns `{ token, user }`.
- `POST /api/auth/login` `{ email, password }` — returns `{ token, user }` (JWT, valid 7 days).
- `GET /api/auth/me` with `Authorization: Bearer <token>` — the logged-in user.
- `GET /api/ev-profiles` — predefined EV models, plus the user's own profiles when a token is sent.
- `POST /api/ev-profiles`, `PUT /api/ev-profiles/:id`, `DELETE /api/ev-profiles/:id` (token required) — manage the user's own EV profiles; predefined models cannot be changed.

The Express app is exported from `src/app.ts` (no `listen`) and re-exported from `src/index.ts` for Cloud Functions; `src/server.ts` is the only entry that calls `listen`.

### Frontend

```bash
cd frontend
npm install
npm start                   # http://localhost:4200 (creates src/environments/environment.ts if missing)
```

Edit `src/environments/environment.ts` (git-ignored) and set `arcgisApiKey` and `apiBaseUrl`. Start the backend first so the map can load stations from `/api/stations`.

The map (`src/app/map`) uses `@arcgis/core` with the `arcgis/streets` basemap, centered on Romania (`[25.0, 45.9]`, zoom 7). Stations are loaded by a `WFSLayer` from the GeoServer WFS (`geoserverUrl` in the environment file) and drawn with a `ClassBreaksRenderer` (orange: >= 50 kW, blue: below), a `Legend` widget and a popup showing name, power and connectors. ArcGIS static assets are copied to `/assets` by `angular.json`.

### GeoServer (WFS for the charging stations)

GeoServer publishes the PostGIS table `charging_stations` as an OGC WFS service, which the frontend consumes through an ArcGIS `WFSLayer`.

```bash
cd geoserver
docker compose up -d        # http://localhost:8080/geoserver (admin / geoserver, override with GEOSERVER_ADMIN_PASSWORD)
./setup.sh                  # creates workspace `epath`, the PostGIS store (from backend/.env DATABASE_URL) and publishes the layer
```

- Test: `http://localhost:8080/geoserver/epath/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=epath:charging_stations&count=1&outputFormat=application/json`
- CORS is enabled for `http://localhost:4200` (`CORS_ALLOWED_ORIGINS` in `docker-compose.yml`); add the Hosting domain when deploying.

### Import charging stations (Open Charge Map, Romania)

```bash
cd backend
npm run import-stations
```

Idempotent: stations are upserted by Open Charge Map id. Operator and connector names are resolved from the OCM reference data (the `compact` response only contains ids).

## Firebase (deployment prep only — nothing is deployed)

- `firebase.json` / `.firebaserc`: Firebase Hosting serves `frontend/dist/epath-frontend/browser` with an SPA fallback to `index.html`. Replace `your-firebase-project-id` in `.firebaserc` with the real project id.
- Backend: `backend/Dockerfile` builds an image for Cloud Run (listens on `PORT`). For Cloud Functions, `src/index.ts` re-exports the Express `app` without `listen`; wrap it with `onRequest(app)` from `firebase-functions` when deploying.

Future steps (not done yet):

```bash
cd frontend && npm run build                 # builds the Hosting bundle
firebase deploy --only hosting               # needs firebase-tools + a project id
```

Before deploying, set the production `apiBaseUrl` (Cloud Run / Functions URL) in the frontend environment, add the Hosting domain to the ArcGIS key referrers, and set `CORS_ORIGIN` on the backend to the Hosting domain.

## Assumptions

- The backend connects directly to Postgres (`postgres` role), so RLS does not block it.
- The Supabase direct host (`db.<ref>.supabase.co`) is IPv6-only, so `DATABASE_URL` uses the Session pooler (IPv4).
- `GET /api/stations` defaults to `radius_km=50` and returns at most 2000 stations, nearest first.
- The ArcGIS key is bundled into the browser app, so it must be restricted by referrer in the ArcGIS developer dashboard (e.g. `http://localhost:4200/*` and the Firebase Hosting domain). Requests without a matching `Referer` header (such as plain `curl`) are rejected with 498.
- The frontend loads all stations in a 450 km radius around the center of Romania in a single request (no clustering yet).
- Stations come from Open Charge Map (Romania) and are stored in PostGIS, because the public Esri Feature Service does not cover Romania.
