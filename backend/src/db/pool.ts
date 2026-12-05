import { Pool } from 'pg';
import { config } from '../config/index.js';

let pool: Pool | undefined;

// Lazy pool: created on first use so the app can be imported without a DB.
export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: config.databaseUrl,
      ssl: { rejectUnauthorized: false }, // Supabase requires TLS
      max: 5,
    });
  }
  return pool;
}
