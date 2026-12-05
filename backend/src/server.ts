import { app } from './app.js';
import { config } from './config/index.js';

// Local / Cloud Run entry point: the only place that calls listen().
app.listen(config.port, () => {
  console.log(`ePath backend listening on http://localhost:${config.port}`);
});
