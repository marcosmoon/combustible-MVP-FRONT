import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, submit } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Vehicle } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { Driver } from '../driver.model';
import { DriversService } from '../drivers.service';
import { vehicleLabel } from '../../vehicles/vehicle.model';

interface VehicleOption {
  id: string;
  label: string;
}

interface CardOption {
  value: string;
  label: string;
}

interface AssignmentFormValue {
  /** Empty means "no usual vehicle". */
  vehicleId: string;
  /** Empty means "no assigned card". */
  cardNumber: string;
}

const LIST_URL = '/drivers';
const DEFAULT_ERROR = 'No se pudo guardar el vehículo y la tarjeta. Intenta de nuevo.';
const MAX_VEHICLES = 100;

@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper, PageHeader, RouterLink],
  selector: 'app-driver-vehicle-form',
  styleUrl: './driver-vehicle-form.scss',
  templateUrl: './driver-vehicle-form.html',
})
export class DriverVehicleForm {
  private readonly drivers = inject(DriversService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly router = inject(Router);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly listUrl = LIST_URL;
  protected readonly driverResource = rxResource({ stream: () => this.drivers.get(this.id) });
  protected readonly vehiclesResource = rxResource({
    stream: () => this.vehiclesService.list({ page: 1, pageSize: MAX_VEHICLES }),
  });

  protected readonly driver = computed<Driver | null>(() =>
    this.driverResource.hasValue() ? this.driverResource.value() : null,
  );
  private readonly vehicles = computed<Vehicle[]>(() =>
    this.vehiclesResource.hasValue() ? this.vehiclesResource.value().items : [],
  );
  protected readonly currentIsInactive = computed(() => {
    const currentId = this.driver()?.vehicleId;
    return currentId != null && this.vehicles().some((v) => v.id === currentId && !v.active);
  });
  /** Active vehicles, plus the current one (flagged if deactivated) so the select never hides what is saved. */
  protected readonly options = computed<VehicleOption[]>(() => {
    const options = this.vehicles()
      .filter((vehicle) => vehicle.active)
      .map((vehicle) => ({ id: vehicle.id, label: this.label(vehicle) }));
    const current = this.driver();
    if (current?.vehicleId && !options.some((option) => option.id === current.vehicleId)) {
      const suffix = this.currentIsInactive() ? ' (actual, de baja)' : ' (actual)';
      options.unshift({
        id: current.vehicleId,
        label: `${current.vehiclePlate ?? 'Vehículo actual'}${suffix}`,
      });
    }
    return options;
  });
  protected readonly vehicleHint = computed(() =>
    this.currentIsInactive()
      ? 'El vehículo habitual actual está dado de baja. Elige otro vehículo o "Sin vehículo habitual" para poder guardar.'
      : 'Las cargas con la tarjeta del conductor se asocian a este vehículo.',
  );
  /** The API flags `missingCard` when the assigned card is no longer active in the corporate directory. */
  protected readonly currentCardIsInactive = computed(() => {
    const current = this.driver();
    return current?.cardNumber != null && current.missingCard;
  });
  /** Active cards of the user, plus the assigned one (flagged if no longer active) so the select never hides what is saved. */
  protected readonly cardOptions = computed<CardOption[]>(() => {
    const current = this.driver();
    if (!current) {
      return [];
    }
    const options = current.cardNumbers.map((card) => ({ value: card, label: card }));
    if (current.cardNumber && this.currentCardIsInactive()) {
      options.unshift({
        value: current.cardNumber,
        label: `${current.cardNumber} (actual, inactiva)`,
      });
    }
    return options;
  });
  protected readonly cardHint = computed(() => {
    if (this.currentCardIsInactive()) {
      return 'La tarjeta asignada ya no está activa en el sistema corporativo. Elige otra tarjeta o "Sin tarjeta asignada" para poder guardar.';
    }
    return this.driver()?.cardNumbers.length === 0
      ? 'El usuario no tiene tarjetas activas en el sistema corporativo.'
      : 'Solo las cargas con esta tarjeta se asocian al conductor; sus otras tarjetas (de gastos, de pagos) no.';
  });
  protected readonly loadFailed = computed(
    () => this.driverResource.error() !== undefined || this.vehiclesResource.error() !== undefined,
  );
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = linkedSignal<Driver | null, AssignmentFormValue>({
    source: this.driver,
    computation: (driver) => ({
      vehicleId: driver?.vehicleId ?? '',
      cardNumber: driver?.cardNumber ?? '',
    }),
  });
  protected readonly form = form(this.value);
  protected readonly saveBlocked = computed(
    () =>
      (this.currentIsInactive() && this.value().vehicleId === this.driver()?.vehicleId) ||
      (this.currentCardIsInactive() && this.value().cardNumber === this.driver()?.cardNumber),
  );

  protected label(vehicle: Vehicle): string {
    return vehicleLabel(vehicle);
  }

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    this.serverErrors.set({});
    await submit(this.form, async () => {
      try {
        await firstValueFrom(
          this.drivers.setAssignment(this.id, {
            vehicleId: this.value().vehicleId || null,
            cardNumber: this.value().cardNumber || null,
          }),
        );
        await this.router.navigate([LIST_URL]);
      } catch (error) {
        this.showSaveError(error);
      }
      return undefined;
    });
  }

  private showSaveError(error: unknown): void {
    const result = toSaveError(error, Object.keys(this.value()), DEFAULT_ERROR);
    this.serverErrors.set(result.fieldErrors);
    this.saveError.set(result.message);
  }
}
