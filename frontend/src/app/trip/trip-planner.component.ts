import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EvProfile, EvProfilesService } from '../services/ev-profiles.service';
import { RouteService } from '../services/route.service';
import { PlaceSearchComponent } from './place-search.component';
import { PlannedRoute, TripPlace, estimateBattery, formatDuration } from './trip';

/**
 * "Plan a trip" section of the map panel: origin, destination, car and battery levels.
 * Solves the route, shows distance / duration / battery estimate and emits the route
 * so the map can draw it.
 */
@Component({
  selector: 'app-trip-planner',
  imports: [FormsModule, DecimalPipe, PlaceSearchComponent],
  template: `
    <app-place-search label="From" (placeChange)="origin.set($event)" />
    <app-place-search label="To" (placeChange)="destination.set($event)" />

    <label>
      Car
      <select [ngModel]="carId()" (ngModelChange)="carId.set($event)">
        <option [ngValue]="null" disabled>Choose a car…</option>
        @if (ownCars().length) {
          <optgroup label="My cars">
            @for (c of ownCars(); track c.id) {
              <option [ngValue]="c.id">{{ c.brand_model }}</option>
            }
          </optgroup>
        }
        <optgroup label="Predefined models">
          @for (c of predefinedCars(); track c.id) {
            <option [ngValue]="c.id">{{ c.brand_model }}</option>
          }
        </optgroup>
      </select>
    </label>

    <div class="row">
      <label>
        Battery at start (%)
        <input type="number" min="1" max="100" [ngModel]="initialSoc()" (ngModelChange)="initialSoc.set($event)" />
      </label>
      <label>
        Minimum on arrival (%)
        <input type="number" min="0" max="99" [ngModel]="minArrivalSoc()" (ngModelChange)="minArrivalSoc.set($event)" />
      </label>
    </div>

    @if (formError()) {
      <p class="error">{{ formError() }}</p>
    }
    <button type="button" class="auth-btn plan" [disabled]="planning()" (click)="plan()">
      {{ planning() ? 'Calculating route…' : 'Plan route' }}
    </button>

    @if (result(); as r) {
      <div class="summary">
        <div class="stats">
          <div><span>Distance</span><b>{{ r.route.distanceKm | number: '1.0-0' }} km</b></div>
          <div><span>Driving time</span><b>{{ duration(r.route.durationMin) }}</b></div>
          <div><span>Energy</span><b>~{{ r.battery.energyKwh | number: '1.0-0' }} kWh</b></div>
        </div>
        @if (r.battery.reachable) {
          <p class="ok">You arrive with <b>~{{ r.battery.arrivalSoc | number: '1.0-0' }}%</b> battery. No charging needed.</p>
        } @else {
          <p class="warn">
            The battery reaches {{ r.minArrivalSoc }}% after <b>~{{ r.battery.rangeKm | number: '1.0-0' }} km</b>.
            You will need to charge on the way.
          </p>
        }
        <p class="note">Simple estimate: base consumption of the {{ r.car.brand_model }}, without elevation or weather yet.</p>
        <button type="button" class="link" (click)="clear()">Clear route</button>
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    label { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; font-weight: 600; font-size: 13px; }
    select, input { padding: 7px 8px; font: inherit; font-weight: 400; border: 1px solid var(--ep-border); border-radius: 6px; background: #fff; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .row label { font-size: 12px; }
    .plan { width: 100%; margin-top: 4px; }
    .error { margin: 0 0 8px; color: #c92a2a; font-size: 13px; }
    .summary { margin-top: 14px; padding: 12px; border: 1px solid var(--ep-border); border-radius: 8px; background: #f8fafc; }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .stats span { display: block; font-size: 11px; text-transform: uppercase; color: var(--ep-muted); }
    .stats b { font-size: 15px; color: var(--ep-navy); }
    .ok, .warn { margin: 10px 0 0; padding: 8px 10px; border-radius: 6px; font-size: 13px; }
    .ok { background: #ebfbee; color: #2b8a3e; }
    .warn { background: #fff4e6; color: #d9480f; }
    .note { margin: 8px 0 0; font-size: 12px; color: var(--ep-muted); }
    .link { margin-top: 6px; padding: 0; font: inherit; font-size: 13px; color: var(--ep-accent-dark); background: none; border: 0; cursor: pointer; }
    .link:hover { text-decoration: underline; }
  `,
})
export class TripPlannerComponent {
  private readonly routeService = inject(RouteService);

  readonly routeChange = output<PlannedRoute | null>();

  readonly origin = signal<TripPlace | null>(null);
  readonly destination = signal<TripPlace | null>(null);
  readonly cars = signal<EvProfile[]>([]);
  readonly carId = signal<number | null>(null);
  readonly initialSoc = signal(90);
  readonly minArrivalSoc = signal(10);

  readonly planning = signal(false);
  readonly formError = signal('');
  readonly result = signal<{
    route: PlannedRoute;
    car: EvProfile;
    minArrivalSoc: number;
    battery: ReturnType<typeof estimateBattery>;
  } | null>(null);

  readonly ownCars = computed(() => this.cars().filter((c) => c.user_id !== null));
  readonly predefinedCars = computed(() => this.cars().filter((c) => c.user_id === null));
  readonly duration = formatDuration;

  constructor() {
    // Guests get the predefined models; logged-in users also their own cars.
    inject(EvProfilesService)
      .list()
      .subscribe({
        next: (cars) => this.cars.set(cars),
        error: () => this.formError.set('Could not load the cars. Is the backend running?'),
      });
  }

  async plan(): Promise<void> {
    const origin = this.origin();
    const destination = this.destination();
    const car = this.cars().find((c) => c.id === this.carId());
    const initialSoc = Number(this.initialSoc());
    const minArrivalSoc = Number(this.minArrivalSoc());

    if (!origin || !destination) return this.formError.set('Choose the start and the destination from the suggestions.');
    if (!car) return this.formError.set('Choose a car.');
    if (!(initialSoc >= 1 && initialSoc <= 100)) return this.formError.set('Battery at start must be between 1 and 100%.');
    if (!(minArrivalSoc >= 0 && minArrivalSoc < initialSoc))
      return this.formError.set('Minimum on arrival must be at least 0% and lower than the battery at start.');

    this.formError.set('');
    this.planning.set(true);
    try {
      const route = await this.routeService.solve(origin, destination);
      const battery = estimateBattery(route.distanceKm, car, initialSoc, minArrivalSoc);
      this.result.set({ route, car, minArrivalSoc, battery });
      this.routeChange.emit(route);
    } catch {
      this.formError.set('Could not calculate the route. Check the two places and try again.');
    } finally {
      this.planning.set(false);
    }
  }

  clear(): void {
    this.result.set(null);
    this.routeChange.emit(null);
  }
}
