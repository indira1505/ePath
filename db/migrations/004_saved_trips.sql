-- route: LineString, coordinates in [lon, lat] order (SRID 4326).
create table if not exists saved_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  ev_profile_id uuid references ev_profiles(id) on delete set null,
  origin_name text,
  destination_name text,
  route extensions.geography(LineString, 4326),
  distance_km numeric,
  duration_min numeric,
  created_at timestamptz not null default now()
);
create index if not exists saved_trips_route_idx on saved_trips using gist (route);
alter table saved_trips enable row level security;
