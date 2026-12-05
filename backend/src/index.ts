// Cloud Functions entry point (no listen()):
//   import { onRequest } from 'firebase-functions/v2/https';
//   export const api = onRequest(app);
// Wiring is deferred to the Firebase deploy milestone.
export { app } from './app.js';
