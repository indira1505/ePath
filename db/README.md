# Database migrations

Plain SQL files, applied in filename order (Supabase SQL Editor or `psql`). They are idempotent (`if not exists`) and mirror the schema already created in Supabase, so they exist to reproduce the database from scratch — do not re-run them against the live DB unless needed.

| File | Content |
|---|---|
| `001_extensions.sql` | PostGIS (`extensions` schema) |
| `002_users.sql` | `users` |
| `003_ev_profiles.sql` | `ev_profiles` |
| `004_saved_trips.sql` | `saved_trips` (route as `geography(LineString)`) |
| `005_trip_stops.sql` | `trip_stops` (location as `geography(Point)`) |
| `006_charging_stations.sql` | `charging_stations`, filled by `backend/npm run import-stations` |
| `007_users_full_name.sql` | adds `users.full_name` (as in the documentation ERD) |
| `008_ev_profiles_erd.sql` | recreates `ev_profiles` as in the ERD (`id serial`, `user_id` NULL = predefined model); `saved_trips.ev_profile_id` becomes `int` |
| `009_ev_profiles_seed.sql` | predefined EV models (Tesla Model 3, VW ID.3, Dacia Spring, …) |
| `010_trips_erd.sql` | recreates `saved_trips` and `trip_stops` as in the ERD (plus `saved_trips.route` for redrawing a saved trip) |

**Warning:** `008` and `010` drop and recreate tables (they were empty when applied). Never re-run them on a database that holds data.

Convention: all geometries use SRID 4326 with coordinates in `[lon, lat]` order; JSON coordinates (`origin_coords`, `destination_coords`) are `[lon, lat]` arrays. The only exception is `trip_stops`, which keeps `latitude` / `longitude` as separate columns, as in the ERD. RLS is enabled on every table; the backend connects directly as `postgres`, so it is not blocked.
