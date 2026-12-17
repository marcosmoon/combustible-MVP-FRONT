import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, max, maxLength, required, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../shared/api-error-notice/api-validation-problem';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { FleetRoute } from '../route.model';
import { RoutesService } from '../routes.service';

interface RouteFormValue {
  name: string;
  origin: string;
  destination: string;
  distanceKm: number | null;
}

const EMPTY_VALUE: RouteFormValue = { name: '', origin: '', destination: '', distanceKm: null };
const DEFAULT_ERROR = 'No se pudo guardar la ruta. Intenta de nuevo.';
const LIST_URL = '/routes';
const FIELDS = ['name', 'origin', 'destination', 'distanceKm'];
const MAX_NAME_LENGTH = 100;
const MAX_PLACE_LENGTH = 150;
const MAX_DISTANCE_KM = 99_999.99;

function toFormValue(route: FleetRoute): RouteFormValue {
  return {
    name: route.name,
    origin: route.origin,
    destination: route.destination,
    distanceKm: route.distanceKm,
  };
}

@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper, PageHeader, RouterLink],
  selector: 'app-route-form',
  styleUrl: './route-form.scss',
  templateUrl: './route-form.html',
})
export class RouteForm {
  private readonly service = inject(RoutesService);
  private readonly router = inject(Router);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected readonly isEdit = this.id !== null;
  protected readonly listUrl = LIST_URL;

  protected readonly existing = rxResource({
    params: () => this.id ?? undefined,
    stream: ({ params }) => this.service.get(params),
  });

  private readonly existingRoute = computed(() =>
    this.existing.hasValue() ? this.existing.value() : null,
  );
  protected readonly loadFailed = computed(() => this.existing.error() !== undefined);
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = linkedSignal<FleetRoute | null, RouteFormValue>({
    source: this.existingRoute,
    computation: (route) => (route ? toFormValue(route) : { ...EMPTY_VALUE }),
  });

  protected readonly form = form(this.value, (path) => {
    required(path.name);
    required(path.origin);
    required(path.destination);
    maxLength(path.name, MAX_NAME_LENGTH, { message: 'Máximo 100 caracteres.' });
    maxLength(path.origin, MAX_PLACE_LENGTH, { message: 'Máximo 150 caracteres.' });
    maxLength(path.destination, MAX_PLACE_LENGTH, { message: 'Máximo 150 caracteres.' });
    required(path.distanceKm);
    validate(path.distanceKm, ({ value }) => {
      const distance = value();
      return distance !== null && distance <= 0
        ? { kind: 'positive', message: 'Debe ser mayor a 0.' }
        : undefined;
    });
    max(path.distanceKm, MAX_DISTANCE_KM, { message: 'Máximo 99,999.99 km.' });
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
        await firstValueFrom(this.save());
        await this.router.navigateByUrl(LIST_URL);
      } catch (error) {
        this.showSaveError(error);
      }
      return undefined;
    });
  }

  private save() {
    const value = this.value();
    const body = {
      name: value.name,
      origin: value.origin,
      destination: value.destination,
      distanceKm: value.distanceKm ?? 0,
    };
    return this.id !== null ? this.service.update(this.id, body) : this.service.create(body);
  }

  private showSaveError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.saveError.set(DEFAULT_ERROR);
      return;
    }
    const problem = (error.error ?? {}) as ApiValidationProblem;
    const fieldErrors = error.status === 400 ? (problem.errors ?? {}) : {};
    const unmapped = Object.entries(fieldErrors)
      .filter(([key]) => !FIELDS.includes(key))
      .flatMap(([, messages]) => messages);
    this.serverErrors.set(
      Object.fromEntries(Object.entries(fieldErrors).filter(([key]) => FIELDS.includes(key))),
    );
    const generic = problem.detail ?? (unmapped.length > 0 ? unmapped.join(' ') : null);
    const hasFieldErrors = Object.keys(this.serverErrors()).length > 0;
    this.saveError.set(generic ?? (hasFieldErrors ? null : DEFAULT_ERROR));
  }
}
