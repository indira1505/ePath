import { config } from '../src/config/index.js';
import { getPool } from '../src/db/pool.js';

const OCM = 'https://api.openchargemap.io/v3';

interface OcmConnection {
  ConnectionTypeID?: number;
  PowerKW?: number;
  Quantity?: number;
  CurrentTypeID?: number;
}
interface OcmPoi {
  ID: number;
  OperatorID?: number;
  AddressInfo?: {
    Title?: string;
    AddressLine1?: string;
    Town?: string;
    Postcode?: string;
    Latitude?: number;
    Longitude?: number;
  };
  Connections?: OcmConnection[];
}
interface RefItem {
  ID: number;
  Title: string;
}

async function ocm<T>(path: string): Promise<T> {
  const res = await fetch(`${OCM}${path}`, { headers: { 'X-API-Key': config.ocmApiKey } });
  if (!res.ok) throw new Error(`Open Charge Map ${path} -> HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function main() {
  // compact=true returns only IDs, so names come from the reference data.
  const ref = await ocm<{ Operators: RefItem[]; ConnectionTypes: RefItem[] }>('/referencedata/');
  const operators = new Map(ref.Operators.map((o) => [o.ID, o.Title]));
  const connTypes = new Map(ref.ConnectionTypes.map((c) => [c.ID, c.Title]));

  const pois = await ocm<OcmPoi[]>('/poi/?output=json&countrycode=RO&maxresults=5000&compact=true&verbose=false');
  console.log(`Fetched ${pois.length} POIs from Open Charge Map`);

  const rows = pois.flatMap((p) => {
    const a = p.AddressInfo;
    if (a?.Longitude == null || a?.Latitude == null) return [];
    const conns = p.Connections ?? [];
    const powers = conns.map((c) => c.PowerKW).filter((x): x is number => typeof x === 'number');
    return [{
      id: p.ID,
      name: a.Title ?? null,
      operator: p.OperatorID != null ? operators.get(p.OperatorID) ?? null : null,
      address: [a.AddressLine1, a.Postcode, a.Town].filter(Boolean).join(', ') || null,
      max_power_kw: powers.length ? Math.max(...powers) : null,
      connectors: JSON.stringify(conns.map((c) => ({
        type: c.ConnectionTypeID != null ? connTypes.get(c.ConnectionTypeID) ?? null : null,
        power_kw: c.PowerKW ?? null,
        quantity: c.Quantity ?? 1,
      }))),
      lon: a.Longitude, // [lon, lat] everywhere
      lat: a.Latitude,
    }];
  });

  const pool = getPool();
  const chunk = 500;
  for (let i = 0; i < rows.length; i += chunk) {
    const part = rows.slice(i, i + chunk);
    await pool.query(
      `INSERT INTO charging_stations (id, name, operator, address, max_power_kw, connectors, location)
       SELECT id, name, operator, address, max_power_kw, connectors::jsonb,
              ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography
         FROM unnest($1::bigint[], $2::text[], $3::text[], $4::text[], $5::numeric[], $6::text[], $7::float8[], $8::float8[])
              AS t(id, name, operator, address, max_power_kw, connectors, lon, lat)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name, operator = EXCLUDED.operator, address = EXCLUDED.address,
         max_power_kw = EXCLUDED.max_power_kw, connectors = EXCLUDED.connectors, location = EXCLUDED.location`,
      [
        part.map((r) => r.id), part.map((r) => r.name), part.map((r) => r.operator),
        part.map((r) => r.address), part.map((r) => r.max_power_kw), part.map((r) => r.connectors),
        part.map((r) => r.lon), part.map((r) => r.lat),
      ],
    );
  }
  const { rows: [c] } = await pool.query('SELECT count(*)::int AS n FROM charging_stations');
  console.log(`Upserted ${rows.length} stations (skipped ${pois.length - rows.length} without coordinates). Table now has ${c.n} rows.`);
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
