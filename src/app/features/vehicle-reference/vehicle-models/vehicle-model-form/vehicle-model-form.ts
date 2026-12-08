import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, disabled, form, required, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../../shared/api-error-notice/api-validation-problem';
import { FormFieldWrapper } from '../../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { CatalogItem } from '../../conuee-catalog.model';
import { ConueeCatalogPicker } from '../conuee-catalog-picker/conuee-catalog-picker';
import { VehicleModel, VehicleModelOrigin, VehicleModelRequest } from '../vehicle-model.model';
import { VehicleModelsService } from '../vehicle-models.service';

interface VehicleModelFormValue {
  brand: string;
  model: string;
  year: number | null;
  fuelTypeId: string;
  combinedKmPerLiter: number | null;
  tankLiters: number | null;
}

const EMPTY_VALUE: VehicleModelFormValue = {
  brand: '',
  model: '',
  year: null,
  fuelTypeId: '',
  combinedKmPerLiter: null,
  tankLiters: null,
};
const DEFAULT_ERROR = 'No se pudo guardar el modelo. Intenta de nuevo.';
const LIST_URL = '/vehicle-reference/vehicle-models';

function toFormValue(model: VehicleModel): VehicleModelFormValue {
  return {
    brand: model.brand,
    model: model.model,
    year: model.year,
    fuelTypeId: model.fuelTypeId,
    combinedKmPerLiter: model.combinedKmPerLiter,
    tankLiters: model.tankLiters,
  };
}

@Component({
  imports: [
    ApiErrorNotice,
    ConueeCatalogPicker,
    FormField,
    FormFieldWrapper,
    PageHeader,
    RouterLink,
  ],
  selector: 'app-vehicle-model-form',
  styleUrl: './vehicle-model-form.scss',
  templateUrl: './vehicle-model-form.html',
})
export class VehicleModelForm {
  private readonly service = inject(VehicleModelsService);
  private readonly router = inject(Router);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected readonly isEdit = this.id !== null;
  protected readonly listUrl = LIST_URL;

  protected readonly fuelTypes = rxResource({ stream: () => this.service.fuelTypes() });
  protected readonly existing = rxResource({
    params: () => this.id ?? undefined,
    stream: ({ params }) => this.service.get(params),
  });

  protected readonly origin = signal<VehicleModelOrigin>('Conuee');
  protected readonly picked = signal<CatalogItem | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  protected readonly existingModel = computed(() =>
    this.existing.hasValue() ? this.existing.value() : null,
  );
  protected readonly isConuee = computed(() =>
    this.isEdit ? this.existingModel()?.origin === 'Conuee' : this.origin() === 'Conuee',
  );
  private readonly allowedFuelTypeIds = computed(() =>
    this.isEdit ? this.existingModel()?.allowedFuelTypeIds : this.picked()?.allowedFuelTypeIds,
  );
  protected readonly fuelOptions = computed(() => {
    const all = this.fuelTypes.hasValue() ? this.fuelTypes.value() : [];
    const allowed = this.allowedFuelTypeIds();
    return this.isConuee() && allowed ? all.filter((fuel) => allowed.includes(fuel.id)) : all;
  });
  protected readonly singleFuel = computed(
    () => this.isConuee() && this.fuelOptions().length === 1,
  );

  protected readonly showForm = computed(() => {
    if (this.isEdit) {
      return this.existingModel() !== null;
    }
    return this.origin() === 'Manual' || this.picked() !== null;
  });
  protected readonly loadFailed = computed(
    () => this.fuelTypes.error() !== undefined || this.existing.error() !== undefined,
  );

  private readonly value = linkedSignal<VehicleModel | null, VehicleModelFormValue>({
    source: this.existingModel,
    computation: (model) => (model ? toFormValue(model) : { ...EMPTY_VALUE }),
  });

  protected readonly form = form(this.value, (path) => {
    required(path.brand);
    required(path.model);
    required(path.year);
    required(path.fuelTypeId);
    required(path.combinedKmPerLiter);
    required(path.tankLiters);
    validate(path.year, ({ value }) => this.positive(value()));
    validate(path.combinedKmPerLiter, ({ value }) => this.positive(value()));
    validate(path.tankLiters, ({ value }) => this.positive(value()));
    disabled(path.fuelTypeId, () => this.singleFuel());
  });

  protected selectOrigin(origin: VehicleModelOrigin): void {
    this.origin.set(origin);
    this.picked.set(null);
    this.value.set({ ...EMPTY_VALUE });
    this.serverErrors.set({});
  }

  protected onPick(item: CatalogItem): void {
    this.picked.set(item);
    const onlyFuel = item.allowedFuelTypeIds.length === 1 ? item.allowedFuelTypeIds[0] : '';
    this.value.set({
      brand: item.brand,
      model: item.model,
      year: item.year,
      fuelTypeId: onlyFuel,
      combinedKmPerLiter: item.combinedKmPerLiter,
      tankLiters: null,
    });
  }

  protected clearPick(): void {
    this.picked.set(null);
    this.value.set({ ...EMPTY_VALUE });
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

  private buildRequest(): Observable<VehicleModel> {
    const value = this.value();
    const manualBody: VehicleModelRequest = {
      brand: value.brand,
      model: value.model,
      year: value.year ?? 0,
      fuelTypeId: value.fuelTypeId,
      combinedKmPerLiter: value.combinedKmPerLiter ?? 0,
      tankLiters: value.tankLiters ?? 0,
    };
    if (this.id !== null) {
      return this.service.update(this.id, manualBody);
    }
    const picked = this.picked();
    if (this.origin() === 'Conuee' && picked) {
      return this.service.createFromConuee({
        vehicleReferenceDataId: picked.id,
        fuelTypeId: this.singleFuel() ? null : value.fuelTypeId,
        tankLiters: manualBody.tankLiters,
      });
    }
    return this.service.createManual(manualBody);
  }

  private showSaveError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.saveError.set(DEFAULT_ERROR);
      return;
    }
    const problem = (error.error ?? {}) as ApiValidationProblem;
    const fieldErrors = error.status === 400 ? (problem.errors ?? {}) : {};
    const visible = this.isConuee() ? ['fuelTypeId', 'tankLiters'] : Object.keys(this.value());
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
