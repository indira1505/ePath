import esriConfig from '@arcgis/core/config';
import { environment } from '../environments/environment';

/**
 * Global ArcGIS setup, done once at startup (main.ts) so that every part of the app
 * (map, trip planner search, routing) uses the API key.
 */
export function configureArcGIS(): void {
  esriConfig.apiKey = environment.arcgisApiKey;
  // Static ArcGIS assets are copied to /assets by angular.json.
  esriConfig.assetsPath = '/assets';
}
