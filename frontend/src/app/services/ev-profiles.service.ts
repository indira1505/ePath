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

/** Fields the user fills in when adding / editing their own profile. */
export type EvProfileInput = Omit<EvProfile, 'id' | 'user_id'>;

export const CONNECTOR_TYPES = ['CCS2', 'Type 2', 'CHAdeMO'];

// The auth interceptor adds the token, so the backend knows whose profiles these are.
@Injectable({ providedIn: 'root' })
export class EvProfilesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/ev-profiles`;

  /** Predefined models + the logged-in user's own profiles. */
  list(): Observable<EvProfile[]> {
    return this.http.get<{ profiles: EvProfile[] }>(this.baseUrl).pipe(map((r) => r.profiles));
  }

  create(input: EvProfileInput): Observable<EvProfile> {
    return this.http.post<{ profile: EvProfile }>(this.baseUrl, input).pipe(map((r) => r.profile));
  }

  update(id: number, input: EvProfileInput): Observable<EvProfile> {
    return this.http.put<{ profile: EvProfile }>(`${this.baseUrl}/${id}`, input).pipe(map((r) => r.profile));
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

/** Estimated range on a full battery, in km (flat road, no weather adjustment). */
export function estimatedRangeKm(p: Pick<EvProfile, 'battery_capacity_kwh' | 'base_consumption_kwh_100km'>): number {
  return Math.round((p.battery_capacity_kwh / p.base_consumption_kwh_100km) * 100);
}
