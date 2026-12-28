import type Polyline from '@arcgis/core/geometry/Polyline';
import type { EvProfile } from '../services/ev-profiles.service';

/** A place chosen in the planner (geocoded). Coordinates are [lon, lat] like everywhere else. */
export interface TripPlace {
  name: string;
  lon: number;
  lat: number;
}

/** The route returned by the ArcGIS routing service. */
export interface PlannedRoute {
  origin: TripPlace;
  destination: TripPlace;
  geometry: Polyline;
  distanceKm: number;
  durationMin: number;
}

export interface BatteryEstimate {
  /** Energy used by the whole trip (kWh). */
  energyKwh: number;
  /** Battery level on arrival (%); can be negative when the car cannot get there. */
  arrivalSoc: number;
  /** True when the car arrives with at least the minimum battery level. */
  reachable: boolean;
  /** Distance the car can drive before reaching the minimum battery level (km). */
  rangeKm: number;
}

/**
 * First, simple estimate: base consumption on a flat road, no elevation or weather yet
 * (those adjust the consumption in the next step).
 */
export function estimateBattery(
  distanceKm: number,
  car: Pick<EvProfile, 'battery_capacity_kwh' | 'base_consumption_kwh_100km'>,
  initialSoc: number,
  minArrivalSoc: number,
): BatteryEstimate {
  const energyKwh = (distanceKm * car.base_consumption_kwh_100km) / 100;
  const arrivalSoc = initialSoc - (energyKwh / car.battery_capacity_kwh) * 100;
  const usableKwh = ((initialSoc - minArrivalSoc) / 100) * car.battery_capacity_kwh;
  const rangeKm = Math.max(0, (usableKwh / car.base_consumption_kwh_100km) * 100);
  return { energyKwh, arrivalSoc, reachable: arrivalSoc >= minArrivalSoc, rangeKm };
}

export function formatDuration(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
