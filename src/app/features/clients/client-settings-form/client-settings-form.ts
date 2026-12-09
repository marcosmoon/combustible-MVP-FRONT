import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, max, min, required, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../shared/api-error-notice/api-validation-problem';
import { ClientSettings } from '../../../shared/models/client-settings.model';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { ClientsService } from '../clients.service';

interface ClientSettingsFormValue {
  performanceTolerancePercent: number | null;
  priceTolerancePercent: number | null;
  defaultKmPerDay: number | null;
}

interface LastUpdate {
  updatedAt: string | null;
  updatedBy: string | null;
}

const EMPTY_VALUE: ClientSettingsFormValue = {
  performanceTolerancePercent: null,
  priceTolerancePercent: null,
  defaultKmPerDay: null,
};
const DEFAULT_ERROR = 'No se pudieron guardar los parámetros. Intenta de nuevo.';
const LIST_URL = '/clients';
const MAX_KM_PER_DAY = 999_999.99;

@Component({
  imports: [ApiErrorNotice, DatePipe, FormField, FormFieldWrapper, PageHeader, RouterLink],
  selector: 'app-client-settings-form',
  styleUrl: './client-settings-form.scss',
  templateUrl: './client-settings-form.html',
})
export class ClientSettingsForm {
  private readonly service = inject(ClientsService);
  private readonly clientId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly listUrl = LIST_URL;
  protected readonly settings = rxResource({
    stream: () => this.service.getSettings(this.clientId),
  });
  protected readonly failed = computed(() => this.settings.error() !== undefined);
  protected readonly title = computed(() => {
    const settings = this.settings.hasValue() ? this.settings.value() : null;
    return settings ? `Parámetros de ${settings.clientName}` : 'Parámetros del cliente';
  });
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});
  protected readonly lastUpdate = signal<LastUpdate | null>(null);

  private readonly saved = signal(false);
  private readonly lastApplied = signal<ClientSettingsFormValue | null>(null);
  private readonly value = signal<ClientSettingsFormValue>({ ...EMPTY_VALUE });

  protected readonly savedVisible = computed(() => {
    const last = this.lastApplied();
    if (last === null) {
      return false;
    }
    const value = this.value();
    return (
      this.saved() &&
      value.performanceTolerancePercent === last.performanceTolerancePercent &&
      value.priceTolerancePercent === last.priceTolerancePercent &&
      value.defaultKmPerDay === last.defaultKmPerDay
    );
  });

  protected readonly form = form(this.value, (path) => {
    required(path.performanceTolerancePercent, {
      message: 'Captura la tolerancia de rendimiento.',
    });
    min(path.performanceTolerancePercent, 0, {
      message: 'La tolerancia de rendimiento debe estar entre 0 y 100.',
    });
    max(path.performanceTolerancePercent, 100, {
      message: 'La tolerancia de rendimiento debe estar entre 0 y 100.',
    });
    required(path.priceTolerancePercent, { message: 'Captura la tolerancia de precio.' });
    min(path.priceTolerancePercent, 0, {
      message: 'La tolerancia de precio debe estar entre 0 y 100.',
    });
    max(path.priceTolerancePercent, 100, {
      message: 'La tolerancia de precio debe estar entre 0 y 100.',
    });
    required(path.defaultKmPerDay, { message: 'Captura los km por día por defecto.' });
    max(path.defaultKmPerDay, MAX_KM_PER_DAY, {
      message: 'Los km por día por defecto no pueden ser mayores que 999,999.99.',
    });
    validate(path.defaultKmPerDay, ({ value }) => {
      const kmPerDay = value();
      return kmPerDay !== null && kmPerDay <= 0
        ? {
            kind: 'positive',
            message: 'Los km por día por defecto deben ser mayores que cero.',
          }
        : undefined;
    });
  });

  constructor() {
    effect(() => {
      if (this.settings.hasValue()) {
        this.applySettings(this.settings.value());
      }
    });
  }

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    this.serverErrors.set({});
    this.saved.set(false);
    await submit(this.form, async () => {
      try {
        const updated = await firstValueFrom(
          this.service.updateSettings(this.clientId, { ...this.value() }),
        );
        this.applySettings(updated);
        this.saved.set(true);
      } catch (error) {
        this.showSaveError(error);
      }
      return undefined;
    });
  }

  private applySettings(settings: ClientSettings): void {
    const applied: ClientSettingsFormValue = {
      performanceTolerancePercent: settings.performanceTolerancePercent,
      priceTolerancePercent: settings.priceTolerancePercent,
      defaultKmPerDay: settings.defaultKmPerDay,
    };
    this.value.set({ ...applied });
    this.lastApplied.set(applied);
    this.lastUpdate.set({ updatedAt: settings.updatedAt, updatedBy: settings.updatedBy });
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
