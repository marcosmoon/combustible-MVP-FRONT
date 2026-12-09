import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { AvailableDriver } from '../driver.model';
import { DriversService } from '../drivers.service';

interface DriverFormValue {
  corporateUserId: string;
}

const LIST_URL = '/drivers';
const DEFAULT_ERROR = 'No se pudo marcar al conductor. Intenta de nuevo.';

@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper, PageHeader, RouterLink],
  selector: 'app-driver-form',
  styleUrl: './driver-form.scss',
  templateUrl: './driver-form.html',
})
export class DriverForm {
  private readonly service = inject(DriversService);
  private readonly router = inject(Router);

  protected readonly listUrl = LIST_URL;
  protected readonly users = rxResource({ stream: () => this.service.listAvailable() });
  protected readonly options = computed(() => (this.users.hasValue() ? this.users.value() : []));
  protected readonly loadFailed = computed(() => this.users.error() !== undefined);
  protected readonly noUsers = computed(
    () => this.users.hasValue() && this.users.value().length === 0,
  );
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = signal<DriverFormValue>({ corporateUserId: '' });
  protected readonly form = form(this.value, (path) => {
    required(path.corporateUserId, { message: 'Selecciona un usuario de la corporativa.' });
  });

  protected label(user: AvailableDriver): string {
    return user.email ? `${user.name} — ${user.email}` : user.name;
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
          this.service.create({ corporateUserId: this.value().corporateUserId }),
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
