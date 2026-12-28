-- saved_trips and trip_stops aligned with the documentation ERD.
-- Both tables were empty, so they are recreated.
--
-- Coordinates: origin_coords / destination_coords are JSON arrays [lon, lat];
-- trip_stops keeps latitude / longitude as separate columns (as in the ERD).
--
-- Extra column (added to the ERD as well): saved_trips.route, the route line in PostGIS,
-- so a saved trip can be drawn again on the map.
begin;

drop table if exists trip_stops;
drop table if exists saved_trips;

create table saved_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  -- RESTRICT: a car used by saved trips cannot be deleted (the API answers 409).
  ev_profile_id int not null references ev_profiles(id) on delete restrict,
  origin_name text not null,
  origin_coords jsonb not null check (jsonb_typeof(origin_coords) = 'array'),           -- [lon, lat]
  destination_name text not null,
  destination_coords jsonb not null check (jsonb_typeof(destination_coords) = 'array'), -- [lon, lat]
  initial_soc_percent int not null check (initial_soc_percent between 0 and 100),
  min_arrival_soc_percent int not null check (min_arrival_soc_percent between 0 and 100),
  total_distance_km numeric check (total_distance_km >= 0),
  estimated_duration_min int check (estimated_duration_min >= 0),
  route extensions.geography(LineString, 4326),
  created_at timestamptz not null default now()
);
create index saved_trips_user_id_idx on saved_trips (user_id);
create index saved_trips_route_idx on saved_trips using gist (route);
alter table saved_trips enable row level security;

create table trip_stops (
  id serial primary key,
  trip_id uuid not null references saved_trips(id) on delete cascade,
  stop_order int not null check (stop_order >= 1),
  station_external_id text not null,  -- Open Charge Map id (= charging_stations.id)
  station_name text not null,
  latitude numeric not null check (latitude between -90 and 90),
  longitude numeric not null check (longitude between -180 and 180),
  arrival_soc_percent int check (arrival_soc_percent between 0 and 100),
  target_soc_percent int check (target_soc_percent between 0 and 100),
  charge_duration_min int check (charge_duration_min >= 0),
  amenities_json jsonb,
  unique (trip_id, stop_order)
);
alter table trip_stops enable row level security;

commit;
