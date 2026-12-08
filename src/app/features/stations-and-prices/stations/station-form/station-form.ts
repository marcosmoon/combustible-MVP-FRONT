import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  FormField,
  form,
  max,
  maxLength,
  min,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../../shared/api-error-notice/api-validation-problem';
import { FormFieldWrapper } from '../../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { StatesService } from '../../states/states.service';
import { ManualStationRequest } from '../station.model';
import { StationsService } from '../stations.service';

interface StationFormValue {
  name: string;
  stateId: string;
  creId: string;
  latitude: number | null;
  longitude: number | null;
}

const EMPTY_VALUE: StationFormValue = {
  name: '',
  stateId: '',
  creId: '',
  latitude: null,
  longitude: null,
};
const DEFAULT_ERROR = 'No se pudo guardar la estación. Intenta de nuevo.';
const LIST_URL = '/stations-and-prices/stations';

@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper, PageHeader, RouterLink],
  selector: 'app-station-form',
  styleUrl: './station-form.scss',
  templateUrl: './station-form.html',
})
export class StationForm {
  private readonly service = inject(StationsService);
  private readonly statesService = inject(StatesService);
  private readonly router = inject(Router);

  protected readonly listUrl = LIST_URL;
  protected readonly states = rxResource({ stream: () => this.statesService.list() });
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});
  protected readonly loadFailed = computed(() => this.states.error() !== undefined);

  private readonly value = signal<StationFormValue>({ ...EMPTY_VALUE });

  protected readonly form = form(this.value, (path) => {
    required(path.name, { message: 'El nombre es obligatorio.' });
    maxLength(path.name, 300, { message: 'El nombre no puede exceder 300 caracteres.' });
    required(path.stateId, { message: 'Selecciona la entidad federativa.' });
    maxLength(path.creId, 50, { message: 'El permiso no puede exceder 50 caracteres.' });
    min(path.latitude, -90, { message: 'La latitud debe estar entre -90 y 90.' });
    max(path.latitude, 90, { message: 'La latitud debe estar entre -90 y 90.' });
    min(path.longitude, -180, { message: 'La longitud debe estar entre -180 y 180.' });
    max(path.longitude, 180, { message: 'La longitud debe estar entre -180 y 180.' });
    validate(path.latitude, ({ value, valueOf }) =>
      value() === null && valueOf(path.longitude) !== null
        ? { kind: 'coordinatePair', message: 'Captura la latitud.' }
        : undefined,
    );
    validate(path.longitude, ({ value, valueOf }) =>
      value() === null && valueOf(path.latitude) !== null
        ? { kind: 'coordinatePair', message: 'Captura la longitud.' }
        : undefined,
    );
  });

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    this.serverErrors.set({});
    await submit(this.form, async () => {
      try {
        const station = await firstValueFrom(this.service.create(this.buildRequest()));
        await this.router.navigate(['/stations-and-prices/stations', station.id]);
      } catch (error) {
        this.showSaveError(error);
      }
      return undefined;
    });
  }

  private buildRequest(): ManualStationRequest {
    const value = this.value();
    return {
      name: value.name.trim(),
      stateId: value.stateId,
      creId: value.creId.trim() || null,
      latitude: value.latitude,
      longitude: value.longitude,
    };
  }

  private showSaveError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.saveError.set(DEFAULT_ERROR);
      return;
    }
    const problem = (error.error ?? {}) as ApiValidationProblem;
    const fieldErrors = error.status === 400 ? (problem.errors ?? {}) : {};
    const visible = Object.keys(this.value());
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
}
