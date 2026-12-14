import { Router } from 'express';
import { AuthedRequest, optionalAuth } from '../auth/jwt.js';
import { listEvProfiles } from '../services/evProfiles.js';

export const evProfilesRouter = Router();

// GET /api/ev-profiles -> { profiles }
// Guests get the predefined models; logged-in users also get their own profiles.
evProfilesRouter.get('/ev-profiles', optionalAuth, async (req: AuthedRequest, res) => {
  try {
    res.json({ profiles: await listEvProfiles(req.userId) });
  } catch (err) {
    console.error('EV profiles query error:', (err as Error).message);
    res.status(500).json({ error: 'Failed to load EV profiles' });
  }
});
