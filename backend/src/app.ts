import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { healthRouter } from './routes/health.js';
import { stationsRouter } from './routes/stations.js';

// The Express app, exported WITHOUT listen() so it can be reused as a
// Cloud Function / Cloud Run handler (see src/index.ts).
export const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

app.use(healthRouter);
app.use('/api', stationsRouter);
