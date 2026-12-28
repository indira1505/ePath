import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CONNECTOR_TYPES,
  EvProfile,
  EvProfileInput,
  EvProfilesService,
  estimatedRangeKm,
} from '../../services/ev-profiles.service';

/** undefined = form closed, 'new' = adding a car, a number = editing that profile id. */
type FormMode = undefined | 'new' | number;

@Component({
  selector: 'app-profile-page',
  imports: [NgTemplateOutlet, ReactiveFormsModule],
  template: `
    <div class="page">
      <h1>My EV profiles</h1>
      <p class="hint">The electric cars used to plan your trips: battery, consumption and charging.</p>

      @if (loadError()) {
        <p class="form-error">{{ loadError() }}</p>
      } @else if (loading()) {
        <p class="hint">Loading profiles…</p>
      } @else {
        <div class="section-head">
          <h2>My cars</h2>
          @if (formMode() === undefined) {
            <button type="button" class="auth-btn small" (click)="openNew()">+ Add car</button>
          }
        </div>

        @if (formMode() !== undefined) {
          <form class="car-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
            <h3>{{ formMode() === 'new' ? 'Add a car' : 'Edit car' }}</h3>
            <div class="grid">
              <label class="wide">
                Model
                <input formControlName="brand_model" placeholder="e.g. Tesla Model Y" />
              </label>
              <label>
                Battery (kWh)
                <input formControlName="battery_capacity_kwh" type="number" min="5" max="250" step="0.1" />
              </label>
              <label>
                Consumption (kWh/100 km)
                <input formControlName="base_consumption_kwh_100km" type="number" min="5" max="60" step="0.1" />
              </label>
              <label>
                Max charging power (kW)
                <input formControlName="max_charge_power_kw" type="number" min="1" max="1000" step="1" />
              </label>
              <label>
                Connector
                <select formControlName="connector_type">
                  @for (c of connectorTypes; track c) {
                    <option [value]="c">{{ c }}</option>
                  }
                </select>
              </label>
            </div>

            @if (form.invalid && form.touched) {
              <p class="field-error">
                Check the values: model is required, battery 5–250 kWh, consumption 5–60 kWh/100 km,
                charging power a whole number between 1 and 1000 kW.
              </p>
            }
            @if (formRange(); as km) {
              <p class="hint">Estimated range on a full battery: <b>~{{ km }} km</b></p>
            }
            @if (saveError()) {
              <p class="form-error">{{ saveError() }}</p>
            }

            <div class="actions">
              <button type="submit" class="auth-btn small" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
              <button type="button" class="link" (click)="closeForm()">Cancel</button>
            </div>
          </form>
        }

        @if (deleteError()) {
          <p class="form-error">{{ deleteError() }}</p>
        }
        @if (own().length === 0) {
          <p class="empty">You have no custom profiles yet. Add one, or start from a predefined model below.</p>
        } @else {
          <ng-container *ngTemplateOutlet="table; context: { $implicit: own(), mine: true }" />
        }

        <h2>Predefined models</h2>
        <p class="hint">Available to everyone. Use one as a template for your own car.</p>
        <ng-container *ngTemplateOutlet="table; context: { $implicit: predefined(), mine: false }" />
      }
    </div>

    <ng-template #table let-profiles let-mine="mine">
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
              <th></th>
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
                <td class="row-actions">
                  @if (!mine) {
                    <button type="button" class="link" (click)="openFromTemplate(p)">Use as template</button>
                  } @else if (confirmingDelete() === p.id) {
                    <span>Delete this car?</span>
                    <button type="button" class="link danger" (click)="remove(p)">Yes, delete</button>
                    <button type="button" class="link" (click)="confirmingDelete.set(null)">No</button>
                  } @else {
                    <button type="button" class="link" (click)="openEdit(p)">Edit</button>
                    <button type="button" class="link danger" (click)="confirmingDelete.set(p.id)">Delete</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </ng-template>
  `,
  styles: `
    :host { display: block; padding: 24px 16px; }
    .page { max-width: 960px; margin: 0 auto; }
    h1 { margin: 0 0 4px; font-size: 24px; color: var(--ep-navy); }
    h2 { margin: 28px 0 4px; font-size: 17px; color: var(--ep-navy); }
    h3 { margin: 0 0 12px; font-size: 15px; color: var(--ep-navy); }
    .hint { margin: 0 0 12px; color: var(--ep-muted); }
    .section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 28px 0 8px; }
    .section-head h2 { margin: 0; }
    .auth-btn.small { margin: 0; padding: 7px 12px; }
    .empty { margin: 8px 0 0; padding: 14px; color: var(--ep-muted); background: #fff; border: 1px dashed var(--ep-border); border-radius: 8px; }
    .form-error { padding: 8px 10px; border-radius: 6px; background: #fff5f5; color: #c92a2a; border: 1px solid #ffc9c9; }
    .field-error { color: #c92a2a; font-size: 12px; }
    .car-form { margin-bottom: 16px; padding: 16px; background: #fff; border: 1px solid var(--ep-accent); border-radius: 8px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
    .grid .wide { grid-column: 1 / -1; }
    label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; font-size: 13px; }
    input, select { padding: 8px 9px; font: inherit; font-weight: 400; border: 1px solid var(--ep-border); border-radius: 6px; background: #fff; }
    .actions { display: flex; align-items: center; gap: 12px; margin-top: 12px; }
    .table-wrap { overflow-x: auto; background: #fff; border: 1px solid var(--ep-border); border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px 12px; text-align: left; white-space: nowrap; border-bottom: 1px solid var(--ep-border); }
    th { font-size: 12px; text-transform: uppercase; color: var(--ep-muted); background: #f8fafc; }
    tr:last-child td { border-bottom: 0; }
    .model { font-weight: 600; }
    .tag { padding: 2px 8px; border-radius: 10px; background: #e7f5ff; color: #1864ab; font-size: 12px; }
    .row-actions { text-align: right; }
    .row-actions span { margin-right: 6px; color: var(--ep-muted); }
    .link { padding: 4px 6px; font: inherit; color: var(--ep-accent-dark); background: none; border: 0; cursor: pointer; }
    .link:hover { text-decoration: underline; }
    .link.danger { color: #c92a2a; }
  `,
})
export class ProfilePageComponent {
  private readonly service = inject(EvProfilesService);
  private readonly fb = inject(FormBuilder);

  readonly profiles = signal<EvProfile[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly own = computed(() => this.profiles().filter((p) => p.user_id !== null));
  readonly predefined = computed(() => this.profiles().filter((p) => p.user_id === null));
  readonly range = estimatedRangeKm;
  readonly connectorTypes = CONNECTOR_TYPES;

  readonly formMode = signal<FormMode>(undefined);
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly confirmingDelete = signal<number | null>(null);
  readonly deleteError = signal('');

  // Same limits as the backend validation.
  readonly form = this.fb.nonNullable.group({
    brand_model: ['', [Validators.required, Validators.maxLength(100)]],
    battery_capacity_kwh: [60, [Validators.required, Validators.min(5), Validators.max(250)]],
    base_consumption_kwh_100km: [16, [Validators.required, Validators.min(5), Validators.max(60)]],
    max_charge_power_kw: [100, [Validators.required, Validators.min(1), Validators.max(1000), Validators.pattern(/^\d+$/)]],
    connector_type: ['CCS2', Validators.required],
  });

  private readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  /** Live range estimate while typing; null when the numbers are not valid yet. */
  readonly formRange = computed(() => {
    const v = this.formValue();
    const battery = Number(v.battery_capacity_kwh);
    const consumption = Number(v.base_consumption_kwh_100km);
    return battery > 0 && consumption > 0 ? estimatedRangeKm({ battery_capacity_kwh: battery, base_consumption_kwh_100km: consumption }) : null;
  });

  constructor() {
    this.load();
  }

  openNew(): void {
    this.form.reset();
    this.openForm('new');
  }

  openFromTemplate(p: EvProfile): void {
    this.form.setValue(this.toInput(p));
    this.openForm('new');
  }

  openEdit(p: EvProfile): void {
    this.form.setValue(this.toInput(p));
    this.openForm(p.id);
  }

  closeForm(): void {
    this.formMode.set(undefined);
    this.saveError.set('');
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const mode = this.formMode();
    const raw = this.form.getRawValue();
    const input: EvProfileInput = { ...raw, brand_model: raw.brand_model.trim() };
    const request = mode === 'new' ? this.service.create(input) : this.service.update(mode as number, input);

    this.saving.set(true);
    this.saveError.set('');
    request.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.profiles.update((list) =>
          mode === 'new' ? [saved, ...list] : list.map((p) => (p.id === saved.id ? saved : p)),
        );
        this.closeForm();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.saveError.set(err.error?.error ?? 'Could not save the car. Is the backend running?');
      },
    });
  }

  remove(p: EvProfile): void {
    this.deleteError.set('');
    this.service.remove(p.id).subscribe({
      next: () => {
        this.profiles.update((list) => list.filter((x) => x.id !== p.id));
        this.confirmingDelete.set(null);
        if (this.formMode() === p.id) this.closeForm();
      },
      error: (err: HttpErrorResponse) => {
        this.confirmingDelete.set(null);
        // e.g. 409: the car is used by saved trips.
        this.deleteError.set(err.error?.error ?? 'Could not delete the car. Please try again.');
      },
    });
  }

  private openForm(mode: 'new' | number): void {
    this.confirmingDelete.set(null);
    this.saveError.set('');
    this.form.markAsUntouched();
    this.formMode.set(mode);
  }

  private toInput(p: EvProfile): EvProfileInput {
    return {
      brand_model: p.brand_model,
      battery_capacity_kwh: p.battery_capacity_kwh,
      base_consumption_kwh_100km: p.base_consumption_kwh_100km,
      max_charge_power_kw: p.max_charge_power_kw,
      connector_type: p.connector_type,
    };
  }

  private load(): void {
    this.service.list().subscribe({
      next: (profiles) => {
        this.profiles.set(profiles);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set('Could not load the EV profiles. Is the backend running?');
      },
    });
  }
}
