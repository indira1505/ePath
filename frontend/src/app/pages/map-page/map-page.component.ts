import { Component, computed, signal } from '@angular/core';
import { MapComponent } from '../../map/map.component';
import { PlannedRoute } from '../../trip/trip';
import { TripPlannerComponent } from '../../trip/trip-planner.component';
import {
  CONNECTOR_OPTIONS,
  ConnectorKind,
  NO_FILTERS,
  POWER_OPTIONS,
  StationFilters,
  hasFilters,
} from '../../map/station-filters';

// Map page: side panel (left) + interactive map (right).
// The legend is drawn on the map by the ArcGIS Legend widget.
@Component({
  selector: 'app-map-page',
  imports: [MapComponent, TripPlannerComponent],
  template: `
    <aside class="panel">
      <h2>Plan a trip</h2>
      <app-trip-planner (routeChange)="route.set($event)" />

      <h2 class="next">Charging stations</h2>
      <p class="status">{{ status() }}</p>

      <h3>Filters</h3>
      <label>
        Minimum power
        <select (change)="setPower($any($event.target).value)">
          @for (o of powerOptions; track o.label) {
            <option [value]="o.value ?? ''" [selected]="o.value === filters().minPowerKw">{{ o.label }}</option>
          }
        </select>
      </label>
      <label>
        Connector type
        <select (change)="setConnector($any($event.target).value)">
          @for (o of connectorOptions; track o.label) {
            <option [value]="o.value ?? ''" [selected]="o.value === filters().connector">{{ o.label }}</option>
          }
        </select>
      </label>
      @if (filtersActive()) {
        <button type="button" class="reset" (click)="filters.set(noFilters)">Reset filters</button>
      }

      <h3>Using the map</h3>
      <ul class="tips">
        <li>Search for a city or an address in the search bar.</li>
        <li>Click a station to see its details (power, connectors, operator).</li>
        <li>The home button brings the map back to Romania.</li>
        <li>Switch between the street and satellite basemaps in the bottom-right corner.</li>
      </ul>
    </aside>
    <app-map class="map" [filters]="filters()" [route]="route()" (statusChange)="status.set($event)" />
  `,
  styles: `
    :host { display: flex; height: 100%; }
    .panel {
      width: 340px; flex-shrink: 0; overflow-y: auto; padding: 16px;
      background: #fff; border-right: 1px solid var(--ep-border);
    }
    .map { flex: 1; min-width: 0; }
    h2 { margin: 0 0 10px; font-size: 18px; color: var(--ep-navy); }
    h2.next { margin: 24px 0 4px; padding-top: 16px; border-top: 1px solid var(--ep-border); }
    h3 { margin: 20px 0 8px; font-size: 13px; text-transform: uppercase; color: var(--ep-muted); }
    .status { margin: 0; color: var(--ep-muted); }
    label { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; font-weight: 600; font-size: 13px; }
    select { padding: 7px 8px; font: inherit; font-weight: 400; border: 1px solid var(--ep-border); border-radius: 6px; background: #fff; }
    .reset {
      padding: 6px 10px; font: inherit; cursor: pointer; color: var(--ep-accent-dark);
      background: #fff; border: 1px solid var(--ep-accent); border-radius: 6px;
    }
    .reset:hover { background: #ebfbee; }
    ul { margin: 0; padding: 0 0 0 18px; color: #333; font-size: 13px; }
    li { margin-bottom: 4px; }
    @media (max-width: 700px) {
      :host { flex-direction: column; }
      .panel { width: auto; max-height: 40%; border-right: 0; border-bottom: 1px solid var(--ep-border); }
    }
  `,
})
export class MapPageComponent {
  readonly status = signal('Loading map…');
  readonly route = signal<PlannedRoute | null>(null);
  readonly filters = signal<StationFilters>(NO_FILTERS);
  readonly filtersActive = computed(() => hasFilters(this.filters()));

  readonly powerOptions = POWER_OPTIONS;
  readonly connectorOptions = CONNECTOR_OPTIONS;
  readonly noFilters = NO_FILTERS;

  setPower(value: string): void {
    this.filters.update((f) => ({ ...f, minPowerKw: value === '' ? null : Number(value) }));
  }

  setConnector(value: string): void {
    this.filters.update((f) => ({ ...f, connector: value === '' ? null : (value as ConnectorKind) }));
  }
}
