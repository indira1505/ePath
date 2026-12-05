import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { StationsService } from './stations.service';

describe('StationsService', () => {
  it('calls /api/stations with lon, lat and radius_km (in that order)', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(StationsService);
    const http = TestBed.inject(HttpTestingController);

    service.getStations(25, 45.9, 450).subscribe();

    const req = http.expectOne((r) => r.url.endsWith('/api/stations'));
    expect(req.request.params.keys()).toEqual(['lon', 'lat', 'radius_km']);
    expect(req.request.params.get('lon')).toBe('25');
    expect(req.request.params.get('lat')).toBe('45.9');
    expect(req.request.params.get('radius_km')).toBe('450');
    req.flush({ count: 0, stations: [] });
    http.verify();
  });
});
