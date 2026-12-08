import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../shared/api-error-notice/api-validation-problem';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { AvailableCompany } from '../client.model';
import { ClientsService } from '../clients.service';

interface ActivateFormValue {
  externalId: string;
}

const LIST_URL = '/clients';
const DEFAULT_ERROR = 'No se pudo activar la empresa. Intenta de nuevo.';

@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper, PageHeader, RouterLink],
  selector: 'app-client-activate',
  styleUrl: './client-activate.scss',
  templateUrl: './client-activate.html',
})
export class ClientActivate {
  private readonly service = inject(ClientsService);
  private readonly router = inject(Router);

  protected readonly listUrl = LIST_URL;
  protected readonly companies = rxResource({ stream: () => this.service.listAvailable() });
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});
  protected readonly loadFailed = computed(() => this.companies.error() !== undefined);
  protected readonly noCompanies = computed(
    () => this.companies.hasValue() && this.companies.value().length === 0,
  );

  private readonly value = signal<ActivateFormValue>({ externalId: '' });
  protected readonly search = signal('');
  /** The chosen company stays listed even when the search no longer matches it. */
  protected readonly options = computed(() => {
    const companies = this.companies.hasValue() ? this.companies.value() : [];
    const term = this.search().trim().toLocaleLowerCase('es-MX');
    const selected = this.value().externalId;
    return companies.filter(
      (company) =>
        company.externalId === selected ||
        this.label(company).toLocaleLowerCase('es-MX').includes(term),
    );
  });

  protected readonly form = form(this.value, (path) => {
    required(path.externalId, { message: 'Selecciona una empresa de la corporativa.' });
  });

  protected label(company: AvailableCompany): string {
    return company.rfc ? `${company.name} — ${company.rfc}` : company.name;
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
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
        await firstValueFrom(this.service.activate({ externalId: this.value().externalId }));
        await this.router.navigate([LIST_URL]);
      } catch (error) {
        this.showSaveError(error);
      }
      return undefined;
    });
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
