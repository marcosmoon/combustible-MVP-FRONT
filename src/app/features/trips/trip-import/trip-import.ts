import { downloadCsv } from '../../../shared/csv/csv';
import { Component, inject, output, signal } from '@angular/core';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { CSV_HEADER, CSV_TEMPLATE, parseAssignmentsCsv } from '../assignments-csv';
import { ImportTripsResult } from '../trip.model';
import { TripsService } from '../trips.service';

interface ImportSummary {
  imported: number;
  created: number;
  updated: number;
  /** Line of the file of each rejected row. */
  errors: { line: number; message: string }[];
}

const DEFAULT_ERROR = 'No se pudo importar el archivo. Intenta de nuevo.';

/** Reads a CSV `fecha,conductor,placa,ruta`, sends it to the API and lists what it rejected by line. */
@Component({
  imports: [ApiErrorNotice],
  selector: 'app-trip-import',
  styleUrl: './trip-import.scss',
  templateUrl: './trip-import.html',
})
export class TripImport {
  private readonly service = inject(TripsService);

  /** Emits after an import that saved something, so the list can refresh. */
  readonly imported = output();
  readonly closed = output();

  protected readonly header = CSV_HEADER;
  protected readonly busy = signal(false);
  protected readonly problem = signal<string | null>(null);
  protected readonly summary = signal<ImportSummary | null>(null);

  protected downloadTemplate(): void {
    downloadCsv('viajes-plantilla.csv', CSV_TEMPLATE);
  }

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    if (!file || this.busy()) {
      return;
    }
    this.problem.set(null);
    this.summary.set(null);

    const parsed = parseAssignmentsCsv(await file.text());
    input.value = '';
    if (parsed.problem !== null) {
      this.problem.set(parsed.problem);
      return;
    }

    this.busy.set(true);
    this.service.import(parsed.rows).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.summary.set(this.toSummary(result, parsed.lines));
        if (result.imported > 0) {
          this.imported.emit();
        }
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.problem.set(toSaveError(error, ['rows'], DEFAULT_ERROR).message);
      },
    });
  }

  private toSummary(result: ImportTripsResult, lines: number[]): ImportSummary {
    return {
      imported: result.imported,
      created: result.created,
      updated: result.updated,
      errors: result.errors.map((e) => ({ line: lines[e.row - 1] ?? e.row, message: e.message })),
    };
  }
}
