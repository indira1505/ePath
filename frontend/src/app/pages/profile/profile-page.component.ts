import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { EvProfile, EvProfilesService, estimatedRangeKm } from '../../services/ev-profiles.service';

@Component({
  selector: 'app-profile-page',
  template: `
    <div class="page">
      <h1>My EV profiles</h1>
      <p class="hint">The electric cars used to plan your trips: battery, consumption and charging.</p>

      @if (error()) {
        <p class="form-error">{{ error() }}</p>
      } @else if (loading()) {
        <p class="hint">Loading profiles…</p>
      } @else {
        <h2>My cars</h2>
        @if (own().length === 0) {
          <p class="empty">You have no custom profiles yet.</p>
        } @else {
          <ng-container *ngTemplateOutlet="table; context: { $implicit: own() }" />
        }

        <h2>Predefined models</h2>
        <p class="hint">Available to everyone. Typical values, useful as a starting point.</p>
        <ng-container *ngTemplateOutlet="table; context: { $implicit: predefined() }" />
      }
    </div>

    <ng-template #table let-profiles>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Model</th>
              <th>Battery</th>
              <th>Consumption</th>
              <th>Est. range</th>
              <th>Max charging</th>
              <th>Connector</th>
            </tr>
          </thead>
          <tbody>
            @for (p of profiles; track p.id) {
              <tr>
                <td class="model">{{ p.brand_model }}</td>
                <td>{{ p.battery_capacity_kwh }} kWh</td>
                <td>{{ p.base_consumption_kwh_100km }} kWh/100 km</td>
                <td>~{{ range(p) }} km</td>
                <td>{{ p.max_charge_power_kw }} kW</td>
                <td><span class="tag">{{ p.connector_type }}</span></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </ng-template>
  `,
  imports: [NgTemplateOutlet],
  styles: `
    :host { display: block; padding: 24px 16px; }
    .page { max-width: 900px; margin: 0 auto; }
    h1 { margin: 0 0 4px; font-size: 24px; color: var(--ep-navy); }
    h2 { margin: 28px 0 4px; font-size: 17px; color: var(--ep-navy); }
    .hint { margin: 0 0 12px; color: var(--ep-muted); }
    .empty {
      margin: 8px 0 0; padding: 14px; color: var(--ep-muted);
      background: #fff; border: 1px dashed var(--ep-border); border-radius: 8px;
    }
    .form-error { padding: 8px 10px; border-radius: 6px; background: #fff5f5; color: #c92a2a; border: 1px solid #ffc9c9; }
    .table-wrap { overflow-x: auto; background: #fff; border: 1px solid var(--ep-border); border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px 12px; text-align: left; white-space: nowrap; border-bottom: 1px solid var(--ep-border); }
    th { font-size: 12px; text-transform: uppercase; color: var(--ep-muted); background: #f8fafc; }
    tr:last-child td { border-bottom: 0; }
    .model { font-weight: 600; }
    .tag { padding: 2px 8px; border-radius: 10px; background: #e7f5ff; color: #1864ab; font-size: 12px; }
  `,
})
export class ProfilePageComponent {
  private readonly service = inject(EvProfilesService);

  readonly profiles = signal<EvProfile[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly own = computed(() => this.profiles().filter((p) => p.user_id !== null));
  readonly predefined = computed(() => this.profiles().filter((p) => p.user_id === null));
  readonly range = estimatedRangeKm;

  constructor() {
    this.service.list().subscribe({
      next: (profiles) => {
        this.profiles.set(profiles);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Could not load the EV profiles. Is the backend running?');
      },
    });
  }
}
