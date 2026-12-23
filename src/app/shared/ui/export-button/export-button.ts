import { Component, input, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { toSaveError } from '../../api-error-notice/save-error';
import { ApiErrorNotice } from '../../api-error-notice/api-error-notice';

const DEFAULT_ERROR = 'No se pudo exportar. Intenta de nuevo.';

/**
 * «Exportar CSV» button: asks the API for the file with the filters the screen already has and saves it.
 * `source` returns the file; the parent builds it from its current filters.
 */
@Component({
  imports: [ApiErrorNotice],
  selector: 'app-export-button',
  template: `
    <button type="button" class="btn btn--secondary" [disabled]="busy()" (click)="download()">
      {{ busy() ? 'Exportando…' : label() }}
    </button>
    @if (error(); as message) {
      <app-api-error-notice [message]="message" />
    }
  `,
})
export class ExportButton {
  readonly source = input.required<() => Observable<Blob>>();
  readonly fileName = input.required<string>();
  readonly label = input('Exportar CSV');

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected download(): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.source()().subscribe({
      next: (file) => {
        this.busy.set(false);
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = this.fileName();
        link.click();
        URL.revokeObjectURL(url);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.error.set(toSaveError(error, [], DEFAULT_ERROR).message);
      },
    });
  }
}
