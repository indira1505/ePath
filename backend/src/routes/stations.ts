import { Router } from 'express';
import { findStationsNear } from '../services/stations.js';

export const stationsRouter = Router();

// GET /api/stations?lon=&lat=&radius_km=
stationsRouter.get('/stations', async (req, res) => {
  const lon = Number(req.query.lon);
  const lat = Number(req.query.lat);
  const radiusKm = Number(req.query.radius_km ?? 50);

  if (![lon, lat, radiusKm].every(Number.isFinite) || lon < -180 || lon > 180 || lat < -90 || lat > 90 || radiusKm <= 0 || radiusKm > 1000) {
    res.status(400).json({ error: 'lon (-180..180), lat (-90..90) and radius_km (0..1000] are required numbers' });
    return;
  }

  try {
    const stations = await findStationsNear(lon, lat, radiusKm);
    res.json({ count: stations.length, stations });
  } catch (err) {
    console.error('Stations query error:', (err as Error).message);
    res.status(500).json({ error: 'Failed to query stations' });
  }
});
