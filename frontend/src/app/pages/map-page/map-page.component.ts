import { Component, signal } from '@angular/core';
import { MapComponent } from '../../map/map.component';

// Map page: side panel (left) + interactive map (right).
// The route-planning form and station filters will go into the panel later.
@Component({
  selector: 'app-map-page',
  imports: [MapComponent],
  template: `
    <aside class="panel">
      <h2>Charging stations</h2>
      <p class="status">{{ status() }}</p>

      <h3>Legend</h3>
      <ul class="legend">
        <li><span class="dot fast"></span> Fast charging (≥ 50 kW)</li>
        <li><span class="dot slow"></span> Standard charging (&lt; 50 kW)</li>
      </ul>

      <h3>Using the map</h3>
      <ul class="tips">
        <li>Search for a city or an address in the search bar.</li>
        <li>Click a station to see its details (power, connectors, operator).</li>
        <li>The home button brings the map back to Romania.</li>
        <li>Switch between the street and satellite basemaps in the bottom-right corner.</li>
      </ul>
    </aside>
    <app-map class="map" (statusChange)="status.set($event)" />
  `,
  styles: `
    :host { display: flex; height: 100%; }
    .panel {
      width: 300px; flex-shrink: 0; overflow-y: auto; padding: 16px;
      background: #fff; border-right: 1px solid var(--ep-border);
    }
    .map { flex: 1; min-width: 0; }
    h2 { margin: 0 0 4px; font-size: 18px; color: var(--ep-navy); }
    h3 { margin: 20px 0 8px; font-size: 13px; text-transform: uppercase; color: var(--ep-muted); }
    .status { margin: 0; color: var(--ep-muted); }
    ul { margin: 0; padding: 0; list-style: none; }
    .legend li { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
    .dot { width: 12px; height: 12px; border-radius: 50%; border: 1px solid #fff; box-shadow: 0 0 0 1px #999; }
    .dot.fast { background: #d9480f; }
    .dot.slow { background: #1c7ed6; }
    .tips { list-style: disc; padding-left: 18px; color: #333; font-size: 13px; }
    .tips li { margin-bottom: 4px; }
    @media (max-width: 700px) {
      :host { flex-direction: column; }
      .panel { width: auto; max-height: 40%; border-right: 0; border-bottom: 1px solid var(--ep-border); }
    }
  `,
})
export class MapPageComponent {
  readonly status = signal('Loading map…');
}
