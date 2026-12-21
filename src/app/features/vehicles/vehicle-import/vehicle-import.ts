import { Component, inject, output, signal } from '@angular/core';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { ImportVehicleRow, ImportVehiclesResult } from '../vehicle.model';
import { VEHICLES_CSV_HEADER, VEHICLES_CSV_TEMPLATE, parseVehiclesCsv } from '../vehicles-csv';
import { VehiclesService } from '../vehicles.service';

interface Report {
  applied: boolean;
  created: number;
  updated: number;
  /** Line of the file of each rejected row. */
  errors: { line: number; message: string }[];
}

const DEFAULT_ERROR = 'No se pudo importar el archivo. Intenta de nuevo.';

/** Reads a vehicles CSV, previews what the API would do, and applies it when the dispatcher confirms. */
@Component({
  imports: [ApiErrorNotice],
  selector: 'app-vehicle-import',
  styleUrl: './vehicle-import.scss',
  templateUrl: './vehicle-import.html',
})
export class VehicleImport {
  private readonly service = inject(VehiclesService);

  /** Emits after an import that saved something, so the list can refresh. */
  readonly imported = output();
  readonly closed = output();

  protected readonly header = VEHICLES_CSV_HEADER;
  protected readonly busy = signal(false);
  protected readonly problem = signal<string | null>(null);
  protected readonly report = signal<Report | null>(null);
  private pending: { rows: ImportVehicleRow[]; lines: number[] } | null = null;

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    if (!file || this.busy()) {
      return;
    }
    this.problem.set(null);
    this.report.set(null);
    this.pending = null;

    const parsed = parseVehiclesCsv(await file.text());
    input.value = '';
    if (parsed.problem !== null) {
      this.problem.set(parsed.problem);
      return;
    }
    this.pending = { rows: parsed.rows, lines: parsed.lines };
    this.send(false);
  }

  protected downloadTemplate(): void {
    const url = URL.createObjectURL(
      new Blob([`\uFEFF${VEHICLES_CSV_TEMPLATE}`], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vehiculos.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  protected apply(): void {
    this.send(true);
  }

  protected canApply(): boolean {
    const report = this.report();
    return report !== null && !report.applied && report.created + report.updated > 0;
  }

  private send(apply: boolean): void {
    const pending = this.pending;
    if (!pending || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.problem.set(null);
    this.service.import(pending.rows, apply).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.report.set(this.toReport(result, pending.lines));
        if (apply) {
          this.pending = null;
          this.imported.emit();
        }
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.problem.set(toSaveError(error, ['rows'], DEFAULT_ERROR).message);
      },
    });
  }

  private toReport(result: ImportVehiclesResult, lines: number[]): Report {
    return {
      applied: result.applied,
      created: result.created,
      updated: result.updated,
      errors: result.errors.map((e) => ({ line: lines[e.row - 1] ?? e.row, message: e.message })),
    };
  }
}
