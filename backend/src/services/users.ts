import bcrypt from 'bcryptjs';
import { getPool } from '../db/pool.js';

// Public shape of a user: never includes password_hash.
export interface User {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
}

const BCRYPT_ROUNDS = 10;
const PUBLIC_COLUMNS = 'id, email, full_name, created_at';

export class EmailTakenError extends Error {}

export async function createUser(email: string, password: string, fullName: string): Promise<User> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const { rows } = await getPool().query(
      `INSERT INTO users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING ${PUBLIC_COLUMNS}`,
      [email, passwordHash, fullName],
    );
    return rows[0];
  } catch (err) {
    // 23505 = unique_violation (users.email is UNIQUE).
    if ((err as { code?: string }).code === '23505') throw new EmailTakenError();
    throw err;
  }
}

/** Returns the user if email + password match, otherwise null. */
export async function verifyCredentials(email: string, password: string): Promise<User | null> {
  const { rows } = await getPool().query(
    `SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE email = $1`,
    [email],
  );
  const row = rows[0];
  if (!row || !(await bcrypt.compare(password, row.password_hash))) return null;
  const { password_hash: _hash, ...user } = row;
  return user;
}

export async function findUserById(id: string): Promise<User | null> {
  const { rows } = await getPool().query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`, [id]);
  return rows[0] ?? null;
}
