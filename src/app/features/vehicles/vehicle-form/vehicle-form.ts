import { DecimalPipe, formatNumber } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, max, required, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../shared/api-error-notice/api-validation-problem';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { VehicleModel } from '../../vehicle-reference/vehicle-models/vehicle-model.model';
import { UpdateVehicleRequest, Vehicle, VehicleValueSource, sourceLabel } from '../vehicle.model';
import { VehiclesService } from '../vehicles.service';
import { VehicleModelPicker } from '../vehicle-model-picker/vehicle-model-picker';

interface VehicleFormValue {
  plate: string;
  vehicleModelId: string;
  tankLiters: number | null;
  combinedKmPerLiter: number | null;
  kmPerDay: number | null;
}

const EMPTY_VALUE: VehicleFormValue = {
  plate: '',
  vehicleModelId: '',
  tankLiters: null,
  combinedKmPerLiter: null,
  kmPerDay: null,
};
const DEFAULT_ERROR = 'No se pudo guardar el vehículo. Intenta de nuevo.';
const LIST_URL = '/vehicles';
const MAX_KM_PER_DAY = 999_999.99;

function toFormValue(vehicle: Vehicle): VehicleFormValue {
  return {
    plate: vehicle.plate,
    vehicleModelId: vehicle.vehicleModelId,
    tankLiters: vehicle.tankLiters,
    combinedKmPerLiter: vehicle.combinedKmPerLiter,
    kmPerDay: vehicle.kmPerDay,
  };
}

@Component({
  imports: [
    ApiErrorNotice,
    DecimalPipe,
    FormField,
    FormFieldWrapper,
    PageHeader,
    RouterLink,
    VehicleModelPicker,
  ],
  selector: 'app-vehicle-form',
  styleUrl: './vehicle-form.scss',
  templateUrl: './vehicle-form.html',
})
export class VehicleForm {
  private readonly service = inject(VehiclesService);
  private readonly router = inject(Router);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected readonly isEdit = this.id !== null;
  protected readonly listUrl = LIST_URL;

  protected readonly existing = rxResource({
    params: () => this.id ?? undefined,
    stream: ({ params }) => this.service.get(params),
  });

  protected readonly existingVehicle = computed(() =>
    this.existing.hasValue() ? this.existing.value() : null,
  );
  protected readonly loadFailed = computed(() => this.existing.error() !== undefined);
  protected readonly picked = signal<VehicleModel | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = linkedSignal<Vehicle | null, VehicleFormValue>({
    source: this.existingVehicle,
    computation: (vehicle) => (vehicle ? toFormValue(vehicle) : { ...EMPTY_VALUE }),
  });

  protected readonly form = form(this.value, (path) => {
    required(path.plate, { when: () => !this.isEdit });
    required(path.vehicleModelId, { when: () => !this.isEdit });
    required(path.tankLiters);
    required(path.combinedKmPerLiter);
    validate(path.tankLiters, ({ value }) => this.positive(value()));
    validate(path.combinedKmPerLiter, ({ value }) => this.positive(value()));
    validate(path.kmPerDay, ({ value }) => this.positive(value()));
    max(path.kmPerDay, MAX_KM_PER_DAY, { message: 'Máximo 999,999.99 km/día.' });
  });

  protected onPick(model: VehicleModel): void {
    this.picked.set(model);
    this.value.update((value) => ({
      ...value,
      vehicleModelId: model.id,
      tankLiters: model.tankLiters,
      combinedKmPerLiter: model.combinedKmPerLiter,
    }));
    this.serverErrors.set({});
  }

  protected clearPick(): void {
    this.picked.set(null);
    this.value.update((value) => ({
      ...value,
      vehicleModelId: '',
      tankLiters: null,
      combinedKmPerLiter: null,
    }));
  }

  protected sourceHint(source: VehicleValueSource): string {
    return `Origen actual: ${sourceLabel(source)}.`;
  }

  protected kmPerDayHint(vehicle: Vehicle): string {
    if (vehicle.kmPerDaySource === 'Vehicle') {
      return 'Origen actual: Vehículo. Si lo dejas vacío, se usa el valor de la empresa.';
    }
    const companyDefault = formatNumber(vehicle.effectiveKmPerDay, 'es-MX', '1.0-2');
    return `Origen actual: Empresa (${companyDefault} km/día).`;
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
        await firstValueFrom(this.buildRequest());
        await this.router.navigateByUrl(LIST_URL);
      } catch (error) {
        this.showSaveError(error);
      }
      return undefined;
    });
  }

  private buildRequest(): Observable<Vehicle> {
    const value = this.value();
    if (this.id !== null) {
      const body: UpdateVehicleRequest = {
        tankLiters: value.tankLiters ?? 0,
        combinedKmPerLiter: value.combinedKmPerLiter ?? 0,
        kmPerDay: value.kmPerDay,
      };
      return this.service.update(this.id, body);
    }
    return this.service.create({ plate: value.plate, vehicleModelId: value.vehicleModelId });
  }

  private showSaveError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.saveError.set(DEFAULT_ERROR);
      return;
    }
    const problem = (error.error ?? {}) as ApiValidationProblem;
    const fieldErrors = error.status === 400 ? (problem.errors ?? {}) : {};
    const visible = this.isEdit ? ['tankLiters', 'combinedKmPerLiter', 'kmPerDay'] : ['plate'];
    const unmapped = Object.entries(fieldErrors)
      .filter(([key]) => !visible.includes(key))
      .flatMap(([, messages]) => messages);
    this.serverErrors.set(
      Object.fromEntries(Object.entries(fieldErrors).filter(([key]) => visible.includes(key))),
    );
    const generic = problem.detail ?? (unmapped.length > 0 ? unmapped.join(' ') : null);
    const hasFieldErrors = Object.keys(this.serverErrors()).length > 0;
    this.saveError.set(generic ?? (hasFieldErrors ? null : DEFAULT_ERROR));
  }

  private positive(value: number | null): { kind: string; message: string } | undefined {
    return value !== null && value <= 0
      ? { kind: 'positive', message: 'Debe ser mayor a 0.' }
      : undefined;
  }
}
