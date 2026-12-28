import { Injectable } from '@angular/core';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import Polyline from '@arcgis/core/geometry/Polyline';
import * as route from '@arcgis/core/rest/route';
import FeatureSet from '@arcgis/core/rest/support/FeatureSet';
import RouteParameters from '@arcgis/core/rest/support/RouteParameters';
import { PlannedRoute, TripPlace } from '../trip/trip';

// ArcGIS Location Platform routing service (uses the API key set in arcgis-config.ts).
const ROUTE_URL = 'https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World';

@Injectable({ providedIn: 'root' })
export class RouteService {
  /** Fastest driving route between two places. */
  async solve(origin: TripPlace, destination: TripPlace): Promise<PlannedRoute> {
    const stops = [origin, destination].map(
      (p) =>
        new Graphic({
          geometry: new Point({ longitude: p.lon, latitude: p.lat }),
          attributes: { Name: p.name },
        }),
    );
    const params = new RouteParameters({
      stops: new FeatureSet({ features: stops }),
      returnRoutes: true,
      returnDirections: false,
      outSpatialReference: { wkid: 4326 },
    });

    const result = await route.solve(ROUTE_URL, params);
    const graphic = result.routeResults[0]?.route;
    if (!graphic?.geometry) throw new Error('No route found');

    return {
      origin,
      destination,
      geometry: graphic.geometry as Polyline,
      distanceKm: Number(graphic.attributes['Total_Kilometers']),
      durationMin: Number(graphic.attributes['Total_TravelTime']),
    };
  }
}
