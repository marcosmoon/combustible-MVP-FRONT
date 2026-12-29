import { Component, computed, inject, input, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { OptionsNotice } from '../../../shared/ui/options-notice/options-notice';
import { vehicleLabel } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { FuelLoad } from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';

const DEFAULT_ERROR = 'No se pudo cambiar el vehículo. Intenta de nuevo.';
const VEHICLE_OPTIONS_LIMIT = 100;

/** Moves a load to another vehicle; emits the load returned by the API, with its checks re-evaluated. */
@Component({
  imports: [OptionsNotice],
  selector: 'app-correct-vehicle',
  template: `
    @if (open()) {
      <form class="correct" (submit)="save($event)">
        <p class="hint" id="cv-help">
          Al cambiar el vehículo se vuelven a evaluar los controles de esta carga.
        </p>
        <label for="cv-vehicle">Nuevo vehículo</label>
        <select
          id="cv-vehicle"
          aria-describedby="cv-help"
          (change)="vehicleId.set($any($event.target).value)"
        >
          <option value="">Selecciona un vehículo</option>
          @for (vehicle of options(); track vehicle.id) {
            <option [value]="vehicle.id">{{ vehicleLabel(vehicle) }}</option>
          }
        </select>
        <app-options-notice
          [page]="vehicles.hasValue() ? vehicles.value() : undefined"
          noun="vehículos"
        />
        <button class="btn" type="submit" [disabled]="busy() || !vehicleId()">
          {{ busy() ? 'Guardando…' : 'Guardar' }}
        </button>
        <button class="btn btn--secondary" type="button" (click)="close()">Cancelar</button>
        @if (errorMessage(); as message) {
          <p class="notice notice--error" role="alert">{{ message }}</p>
        } @else if (vehicles.error()) {
          <p class="notice notice--error" role="alert">No se pudieron cargar los vehículos.</p>
        }
      </form>
    } @else {
      <button class="btn btn--secondary" type="button" (click)="open.set(true)">
        Cambiar vehículo
      </button>
    }
  `,
  styles: `
    .correct .hint {
      flex-basis: 100%;
    }

    .correct {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
    }
  `,
})
export class CorrectVehicle {
  protected readonly vehicleLabel = vehicleLabel;
  private readonly service = inject(FuelLoadsService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly selectedCompany = inject(SelectedCompanyService);

  readonly load = input.required<FuelLoad>();
  readonly corrected = output<FuelLoad>();

  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected readonly vehicleId = signal('');
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly vehicles = rxResource({
    params: () => (this.open() ? { companyId: this.selectedCompany.companyId() } : undefined),
    stream: () => this.vehiclesService.list({ page: 1, pageSize: VEHICLE_OPTIONS_LIMIT }),
  });
  protected readonly options = computed(() =>
    this.vehicles.hasValue()
      ? this.vehicles.value().items.filter((v) => v.active && v.id !== this.load().vehicleId)
      : [],
  );

  protected save(event: Event): void {
    event.preventDefault();
    if (this.busy() || !this.vehicleId()) {
      return;
    }
    this.busy.set(true);
    this.errorMessage.set(null);
    this.service.correctVehicle(this.load().id, this.vehicleId()).subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.close();
        this.corrected.emit(updated);
      },
      error: (error: unknown) => {
        const failure = toSaveError(error, ['vehicleId'], DEFAULT_ERROR);
        this.busy.set(false);
        this.errorMessage.set(failure.fieldErrors['vehicleId']?.[0] ?? failure.message);
      },
    });
  }

  protected close(): void {
    this.open.set(false);
    this.vehicleId.set('');
    this.errorMessage.set(null);
  }
}
