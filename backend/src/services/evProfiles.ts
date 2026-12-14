import { getPool } from '../db/pool.js';

// Columns as in the documentation ERD. user_id NULL = predefined model.
export interface EvProfile {
  id: number;
  user_id: string | null;
  brand_model: string;
  battery_capacity_kwh: number;
  base_consumption_kwh_100km: number;
  max_charge_power_kw: number;
  connector_type: string;
}

// numeric columns come back from pg as strings: cast them to float.
const COLUMNS = `id, user_id, brand_model,
  battery_capacity_kwh::float AS battery_capacity_kwh,
  base_consumption_kwh_100km::float AS base_consumption_kwh_100km,
  max_charge_power_kw, connector_type`;

/** Predefined models, plus the user's own profiles when userId is given. Own profiles first. */
export async function listEvProfiles(userId?: string): Promise<EvProfile[]> {
  const { rows } = await getPool().query(
    `SELECT ${COLUMNS} FROM ev_profiles
      WHERE user_id IS NULL OR user_id = $1
      ORDER BY user_id IS NULL, brand_model`,
    [userId ?? null],
  );
  return rows;
}
