import { estimateBattery, formatDuration } from './trip';

describe('estimateBattery', () => {
  // 60 kWh battery, 15 kWh/100 km -> 1% battery = 0.6 kWh = 4 km.
  const car = { battery_capacity_kwh: 60, base_consumption_kwh_100km: 15 };

  it('computes energy and arrival battery for a reachable trip', () => {
    const r = estimateBattery(200, car, 90, 10);
    expect(r.energyKwh).toBeCloseTo(30);
    expect(r.arrivalSoc).toBeCloseTo(40);
    expect(r.reachable).toBe(true);
    expect(r.rangeKm).toBeCloseTo(320); // (90% - 10%) of 60 kWh = 48 kWh -> 320 km
  });

  it('flags a trip that needs charging', () => {
    const r = estimateBattery(400, car, 90, 10);
    expect(r.arrivalSoc).toBeCloseTo(-10);
    expect(r.reachable).toBe(false);
    expect(r.rangeKm).toBeCloseTo(320);
  });

  it('counts arriving exactly at the minimum as reachable', () => {
    expect(estimateBattery(320, car, 90, 10).reachable).toBe(true);
  });
});

describe('formatDuration', () => {
  it('formats minutes as hours and minutes', () => {
    expect(formatDuration(172.4)).toBe('2 h 52 min');
    expect(formatDuration(45)).toBe('45 min');
  });
});
