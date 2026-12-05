-- location: Point, coordinates in [lon, lat] order (SRID 4326).
create table if not exists trip_stops (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references saved_trips(id) on delete cascade,
  stop_order int not null,
  station_name text,
  location extensions.geography(Point, 4326) not null,
  arrival_soc numeric,
  departure_soc numeric,
  charge_minutes numeric
);
create index if not exists trip_stops_location_idx on trip_stops using gist (location);
alter table trip_stops enable row level security;
