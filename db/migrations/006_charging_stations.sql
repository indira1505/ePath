-- id = Open Charge Map POI id. location: Point, coordinates in [lon, lat] order (SRID 4326).
create table if not exists charging_stations (
  id bigint primary key,
  name text,
  operator text,
  address text,
  max_power_kw numeric,
  connectors jsonb,
  location extensions.geography(Point, 4326) not null
);
create index if not exists charging_stations_location_idx on charging_stations using gist (location);
alter table charging_stations enable row level security;
