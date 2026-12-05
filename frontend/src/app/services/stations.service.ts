import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Connector {
  type: string | null;
  power_kw: number | null;
  quantity: number;
}

// Coordinates are always [lon, lat].
export interface Station {
  id: number;
  name: string | null;
  operator: string | null;
  address: string | null;
  max_power_kw: number | null;
  connectors: Connector[] | null;
  lon: number;
  lat: number;
  distance_m: number;
}

export interface StationsResponse {
  count: number;
  stations: Station[];
}

@Injectable({ providedIn: 'root' })
export class StationsService {
  private readonly http = inject(HttpClient);

  getStations(lon: number, lat: number, radiusKm: number): Observable<StationsResponse> {
    return this.http.get<StationsResponse>(`${environment.apiBaseUrl}/api/stations`, {
      params: { lon, lat, radius_km: radiusKm },
    });
  }
}
