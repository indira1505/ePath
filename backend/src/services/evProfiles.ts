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

/** Fields a user can set on their own profile. */
export type EvProfileInput = Omit<EvProfile, 'id' | 'user_id'>;

export const CONNECTOR_TYPES = ['CCS2', 'Type 2', 'CHAdeMO'];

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

export async function createEvProfile(userId: string, p: EvProfileInput): Promise<EvProfile> {
  const { rows } = await getPool().query(
    `INSERT INTO ev_profiles (user_id, brand_model, battery_capacity_kwh, base_consumption_kwh_100km, max_charge_power_kw, connector_type)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUMNS}`,
    [userId, p.brand_model, p.battery_capacity_kwh, p.base_consumption_kwh_100km, p.max_charge_power_kw, p.connector_type],
  );
  return rows[0];
}

/** Updates one of the user's own profiles; null if it does not exist or is not theirs. */
export async function updateEvProfile(userId: string, id: number, p: EvProfileInput): Promise<EvProfile | null> {
  const { rows } = await getPool().query(
    `UPDATE ev_profiles
        SET brand_model = $3, battery_capacity_kwh = $4, base_consumption_kwh_100km = $5,
            max_charge_power_kw = $6, connector_type = $7
      WHERE id = $1 AND user_id = $2
      RETURNING ${COLUMNS}`,
    [id, userId, p.brand_model, p.battery_capacity_kwh, p.base_consumption_kwh_100km, p.max_charge_power_kw, p.connector_type],
  );
  return rows[0] ?? null;
}

/** Thrown when a profile cannot be deleted because saved trips use it. */
export class EvProfileInUseError extends Error {}

/** Deletes one of the user's own profiles; false if it does not exist or is not theirs. */
export async function deleteEvProfile(userId: string, id: number): Promise<boolean> {
  try {
    const { rowCount } = await getPool().query('DELETE FROM ev_profiles WHERE id = $1 AND user_id = $2', [id, userId]);
    return (rowCount ?? 0) > 0;
  } catch (err) {
    // 23503 = foreign_key_violation: saved_trips.ev_profile_id is ON DELETE RESTRICT.
    if ((err as { code?: string }).code === '23503') throw new EvProfileInUseError();
    throw err;
  }
}
