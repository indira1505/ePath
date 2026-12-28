import { Router } from 'express';
import { AuthedRequest, optionalAuth, requireAuth } from '../auth/jwt.js';
import {
  CONNECTOR_TYPES,
  EvProfileInUseError,
  EvProfileInput,
  createEvProfile,
  deleteEvProfile,
  listEvProfiles,
  updateEvProfile,
} from '../services/evProfiles.js';

export const evProfilesRouter = Router();

type Validation = { ok: true; value: EvProfileInput } | { ok: false; error: string };

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

/** Validates the request body for create / update. Ranges cover every real EV with some margin. */
function validateProfile(body: unknown): Validation {
  const b = (body ?? {}) as Record<string, unknown>;
  const brandModel = typeof b['brand_model'] === 'string' ? b['brand_model'].trim() : '';

  if (!brandModel || brandModel.length > 100) return { ok: false, error: 'Model name is required (max 100 characters)' };
  if (!inRange(b['battery_capacity_kwh'], 5, 250)) return { ok: false, error: 'Battery capacity must be between 5 and 250 kWh' };
  if (!inRange(b['base_consumption_kwh_100km'], 5, 60))
    return { ok: false, error: 'Consumption must be between 5 and 60 kWh/100 km' };
  if (!inRange(b['max_charge_power_kw'], 1, 1000) || !Number.isInteger(b['max_charge_power_kw']))
    return { ok: false, error: 'Max charging power must be a whole number between 1 and 1000 kW' };
  if (typeof b['connector_type'] !== 'string' || !CONNECTOR_TYPES.includes(b['connector_type']))
    return { ok: false, error: `Connector type must be one of: ${CONNECTOR_TYPES.join(', ')}` };

  return {
    ok: true,
    value: {
      brand_model: brandModel,
      battery_capacity_kwh: b['battery_capacity_kwh'],
      base_consumption_kwh_100km: b['base_consumption_kwh_100km'],
      max_charge_power_kw: b['max_charge_power_kw'],
      connector_type: b['connector_type'],
    },
  };
}

function profileId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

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

// POST /api/ev-profiles  (logged in) -> 201 { profile }
evProfilesRouter.post('/ev-profiles', requireAuth, async (req: AuthedRequest, res) => {
  const check = validateProfile(req.body);
  if (!check.ok) {
    res.status(400).json({ error: check.error });
    return;
  }
  try {
    res.status(201).json({ profile: await createEvProfile(req.userId!, check.value) });
  } catch (err) {
    console.error('EV profile create error:', (err as Error).message);
    res.status(500).json({ error: 'Could not save the EV profile' });
  }
});

// PUT /api/ev-profiles/:id  (logged in, own profiles only) -> 200 { profile }
evProfilesRouter.put('/ev-profiles/:id', requireAuth, async (req: AuthedRequest, res) => {
  const id = profileId(String(req.params['id']));
  const check = validateProfile(req.body);
  if (id === null) {
    res.status(404).json({ error: 'EV profile not found' });
    return;
  }
  if (!check.ok) {
    res.status(400).json({ error: check.error });
    return;
  }
  try {
    const profile = await updateEvProfile(req.userId!, id, check.value);
    // Predefined models and other users' profiles look "not found" on purpose.
    if (!profile) {
      res.status(404).json({ error: 'EV profile not found' });
      return;
    }
    res.json({ profile });
  } catch (err) {
    console.error('EV profile update error:', (err as Error).message);
    res.status(500).json({ error: 'Could not save the EV profile' });
  }
});

// DELETE /api/ev-profiles/:id  (logged in, own profiles only) -> 204
evProfilesRouter.delete('/ev-profiles/:id', requireAuth, async (req: AuthedRequest, res) => {
  const id = profileId(String(req.params['id']));
  try {
    if (id === null || !(await deleteEvProfile(req.userId!, id))) {
      res.status(404).json({ error: 'EV profile not found' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    if (err instanceof EvProfileInUseError) {
      res.status(409).json({ error: 'This car is used by saved trips and cannot be deleted' });
      return;
    }
    console.error('EV profile delete error:', (err as Error).message);
    res.status(500).json({ error: 'Could not delete the EV profile' });
  }
});
