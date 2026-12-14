import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

// Same fields as the ev_profiles table (documentation ERD). user_id null = predefined model.
export interface EvProfile {
  id: number;
  user_id: string | null;
  brand_model: string;
  battery_capacity_kwh: number;
  base_consumption_kwh_100km: number;
  max_charge_power_kw: number;
  connector_type: string;
}

@Injectable({ providedIn: 'root' })
export class EvProfilesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/ev-profiles`;

  /** Predefined models + the logged-in user's own profiles (token added by the interceptor). */
  list(): Observable<EvProfile[]> {
    return this.http.get<{ profiles: EvProfile[] }>(this.baseUrl).pipe(map((r) => r.profiles));
  }
}

/** Estimated range on a full battery, in km (flat road, no weather adjustment). */
export function estimatedRangeKm(p: EvProfile): number {
  return Math.round((p.battery_capacity_kwh / p.base_consumption_kwh_100km) * 100);
}
