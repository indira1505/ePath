import { getPool } from '../db/pool.js';

export interface Station {
  id: number;
  name: string | null;
  operator: string | null;
  address: string | null;
  max_power_kw: number | null;
  connectors: unknown;
  lon: number;
  lat: number;
  distance_m: number;
}

// Coordinates are always [lon, lat]: ST_MakePoint(lon, lat).
export async function findStationsNear(lon: number, lat: number, radiusKm: number): Promise<Station[]> {
  const { rows } = await getPool().query(
    `SELECT id::int AS id, name, operator, address, max_power_kw::float AS max_power_kw, connectors,
            ST_X(location::geometry) AS lon,
            ST_Y(location::geometry) AS lat,
            ST_Distance(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) AS distance_m
       FROM charging_stations
      WHERE ST_DWithin(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3)
      ORDER BY distance_m
      LIMIT 2000`,
    [lon, lat, radiusKm * 1000],
  );
  return rows;
}
