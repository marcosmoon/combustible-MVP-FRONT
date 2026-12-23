import { Component, inject, input, output, signal } from '@angular/core';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { FuelLoad, MAX_RELEASE_REASON_LENGTH } from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';

const DEFAULT_ERROR = 'No se pudo liberar la carga. Intenta de nuevo.';

/** Authorizes an unauthorized load by hand, with a reason; emits the load returned by the API, already reconciled. */
@Component({
  imports: [FormField, FormFieldWrapper],
  selector: 'app-release-load',
  template: `
    @if (open()) {
      <form class="release" novalidate (submit)="save($event)">
        <app-form-field
          label="Motivo de la liberación"
          fieldId="rl-reason"
          [field]="form.reason"
          [hint]="'Hasta ' + maxLength + ' caracteres. No se puede deshacer.'"
          [serverErrors]="reasonErrors()"
        >
          <textarea id="rl-reason" rows="2" [formField]="form.reason"></textarea>
        </app-form-field>
        @if (errorMessage(); as message) {
          <p class="notice notice--error" role="alert">{{ message }}</p>
        }
        <div class="release__actions">
          <button class="btn" type="submit" [disabled]="busy()">
            {{ busy() ? 'Liberando…' : 'Liberar' }}
          </button>
          <button class="btn btn--secondary" type="button" (click)="close()">Cancelar</button>
        </div>
      </form>
    } @else {
      <button class="btn" type="button" (click)="open.set(true)">Liberar carga</button>
    }
  `,
  styles: `
    .release {
      display: grid;
      gap: var(--space-2);
    }

    .release__actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
  `,
})
export class ReleaseLoad {
  private readonly service = inject(FuelLoadsService);

  readonly load = input.required<FuelLoad>();
  readonly released = output<FuelLoad>();

  protected readonly maxLength = MAX_RELEASE_REASON_LENGTH;
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly reasonErrors = signal<string[]>([]);
  protected readonly value = signal({ reason: '' });
  protected readonly form = form(this.value, (path) => {
    required(path.reason, { message: 'El motivo es obligatorio.' });
    maxLength(path.reason, MAX_RELEASE_REASON_LENGTH, {
      message: `Máximo ${MAX_RELEASE_REASON_LENGTH} caracteres.`,
    });
  });

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) {
      return;
    }
    await submit(this.form, async () => {
      this.busy.set(true);
      this.errorMessage.set(null);
      this.reasonErrors.set([]);
      this.service.release(this.load().id, this.value().reason.trim()).subscribe({
        next: (updated) => {
          this.busy.set(false);
          this.close();
          this.released.emit(updated);
        },
        error: (error: unknown) => {
          const failure = toSaveError(error, ['reason'], DEFAULT_ERROR);
          this.busy.set(false);
          this.reasonErrors.set(failure.fieldErrors['reason'] ?? []);
          this.errorMessage.set(failure.fieldErrors['reason'] ? null : failure.message);
        },
      });
      return undefined;
    });
  }

  protected close(): void {
    this.open.set(false);
    this.value.set({ reason: '' });
    this.form().reset();
    this.errorMessage.set(null);
    this.reasonErrors.set([]);
  }
}
