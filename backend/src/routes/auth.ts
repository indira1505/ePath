import { Router } from 'express';
import { AuthedRequest, requireAuth, signToken } from '../auth/jwt.js';
import { EmailTakenError, createUser, findUserById, verifyCredentials } from '../services/users.js';

export const authRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72; // bcrypt only uses the first 72 bytes

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

// POST /api/auth/register  { email, password, full_name } -> 201 { token, user }
authRouter.post('/auth/register', async (req, res) => {
  const email = str(req.body?.email).trim().toLowerCase();
  const password = str(req.body?.password);
  const fullName = str(req.body?.full_name).trim();

  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address' });
    return;
  }
  if (password.length < MIN_PASSWORD || Buffer.byteLength(password) > MAX_PASSWORD) {
    res.status(400).json({ error: `Password must have between ${MIN_PASSWORD} and ${MAX_PASSWORD} characters` });
    return;
  }
  if (!fullName || fullName.length > 100) {
    res.status(400).json({ error: 'Please enter your full name (max 100 characters)' });
    return;
  }

  try {
    const user = await createUser(email, password, fullName);
    res.status(201).json({ token: signToken(user.id), user });
  } catch (err) {
    if (err instanceof EmailTakenError) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }
    console.error('Register error:', (err as Error).message);
    res.status(500).json({ error: 'Could not create the account' });
  }
});

// POST /api/auth/login  { email, password } -> 200 { token, user }
authRouter.post('/auth/login', async (req, res) => {
  const email = str(req.body?.email).trim().toLowerCase();
  const password = str(req.body?.password);

  try {
    const user = email && password ? await verifyCredentials(email, password) : null;
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    res.json({ token: signToken(user.id), user });
  } catch (err) {
    console.error('Login error:', (err as Error).message);
    res.status(500).json({ error: 'Could not log in' });
  }
});

// GET /api/auth/me  (Authorization: Bearer <token>) -> 200 { user }
authRouter.get('/auth/me', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const user = await findUserById(req.userId!);
    if (!user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    res.json({ user });
  } catch (err) {
    console.error('Me error:', (err as Error).message);
    res.status(500).json({ error: 'Could not load the user' });
  }
});
