import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { ImportFuelLoadsResponse } from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';
import {
  FUEL_LOADS_CSV_HEADER,
  FUEL_LOADS_CSV_TEMPLATE,
  FUEL_LOADS_MAX_ROWS,
  FuelLoadsCsvError,
  parseFuelLoadsCsv,
} from '../fuel-loads-csv';

interface Summary {
  imported: number;
  duplicates: number;
  /** Line of the file of each rejected row. */
  errors: FuelLoadsCsvError[];
}

const DEFAULT_ERROR = 'No se pudo importar el archivo. Intenta de nuevo.';
const UNAVAILABLE_ERROR =
  'La base de datos de tarjetas no está disponible. Intenta de nuevo más tarde.';

/**
 * Modal to import fuel loads from a CSV: it reads the file, sends it to the API and lists what the
 * API rejected by line of the file. The parent opens it with `open` and closes it on `closed`.
 */
@Component({
  imports: [ApiErrorNotice],
  selector: 'app-fuel-load-import',
  styleUrl: './fuel-load-import.scss',
  templateUrl: './fuel-load-import.html',
})
export class FuelLoadImport {
  private readonly service = inject(FuelLoadsService);

  readonly open = input(false);
  /** Emits after an import that saved something, so the list can refresh. */
  readonly imported = output();
  readonly closed = output();

  protected readonly header = FUEL_LOADS_CSV_HEADER;
  protected readonly maxRows = FUEL_LOADS_MAX_ROWS;
  protected readonly busy = signal(false);
  protected readonly problem = signal<string | null>(null);
  protected readonly formatErrors = signal<FuelLoadsCsvError[]>([]);
  protected readonly summary = signal<Summary | null>(null);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocus: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        this.returnFocus = document.activeElement as HTMLElement | null;
        this.reset();
        dialog.showModal();
        dialog.querySelector<HTMLElement>('#fuel-load-import-file')?.focus();
      } else if (!this.open() && dialog.open) {
        dialog.close();
        this.returnFocus?.focus();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  protected close(): void {
    if (!this.busy()) {
      this.closed.emit();
    }
  }

  protected downloadTemplate(): void {
    const url = URL.createObjectURL(
      new Blob([`\uFEFF${FUEL_LOADS_CSV_TEMPLATE}`], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cargas-plantilla.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    if (!file || this.busy()) {
      return;
    }
    this.reset();

    const parsed = parseFuelLoadsCsv(await file.text());
    input.value = '';
    if (parsed.problem !== null) {
      this.problem.set(parsed.problem);
      return;
    }
    if (parsed.errors.length > 0) {
      this.formatErrors.set(parsed.errors);
      return;
    }
    if (parsed.rows.length > FUEL_LOADS_MAX_ROWS) {
      this.problem.set(
        `El archivo tiene ${parsed.rows.length} cargas y el máximo por archivo es ${FUEL_LOADS_MAX_ROWS}. Divídelo en varios archivos.`,
      );
      return;
    }

    this.busy.set(true);
    this.service.importLoads(parsed.rows).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.summary.set(this.toSummary(result, parsed.lines));
        if (result.imported > 0) {
          this.imported.emit();
        }
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.problem.set(this.toMessage(error));
      },
    });
  }

  private reset(): void {
    this.problem.set(null);
    this.formatErrors.set([]);
    this.summary.set(null);
  }

  private toSummary(result: ImportFuelLoadsResponse, lines: number[]): Summary {
    return {
      imported: result.imported,
      duplicates: result.duplicates,
      errors: result.errors.map((e) => ({ line: lines[e.row - 1] ?? e.row, message: e.message })),
    };
  }

  private toMessage(error: unknown): string {
    const failure = toSaveError(error, ['rows'], DEFAULT_ERROR);
    if (failure.message !== null && failure.message !== DEFAULT_ERROR) {
      return failure.message;
    }
    if (error instanceof HttpErrorResponse && error.status === 503) {
      return UNAVAILABLE_ERROR;
    }
    return failure.fieldErrors['rows']?.join(' ') ?? DEFAULT_ERROR;
  }
}
