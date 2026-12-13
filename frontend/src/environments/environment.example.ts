// Copy to environment.ts (git-ignored) and fill in your key:
//   cp src/environments/environment.example.ts src/environments/environment.ts
// `npm start` / `npm run build` do this automatically if environment.ts is missing.
export const environment = {
  arcgisApiKey: 'your-arcgis-api-key',
  apiBaseUrl: 'http://localhost:3000',
  // GeoServer OGC endpoint (WFS) that publishes the charging_stations layer.
  geoserverUrl: 'http://localhost:8080/geoserver/epath/ows',
};
