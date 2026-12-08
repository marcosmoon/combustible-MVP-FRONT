import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, switchMap, takeWhile, tap, timer } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ExternalSource, SyncError, SyncRun, SyncStatus } from '../external-source.model';
import { ExternalSourcesService } from '../external-sources.service';

const POLL_INTERVAL_MS = 3000;
const ERROR_PAGE_SIZE = 50;
const DEFAULT_ERROR = 'No se pudo cargar la información. Intenta de nuevo.';

const STATUS_LABELS: Record<SyncStatus, string> = {
  Requested: 'Solicitada',
  Running: 'En curso',
  Succeeded: 'Exitosa',
  NoChanges: 'Sin cambios',
  Failed: 'Fallida',
};

function isActive(run: SyncRun | null): boolean {
  return run?.status === 'Requested' || run?.status === 'Running';
}

function scheduleLabel(dailyAt: string | null): string {
  return dailyAt ? `Diaria ${dailyAt.slice(0, 5)}` : 'Manual';
}

function formatDateOnly(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

@Component({
  imports: [ApiErrorNotice, DatePipe],
  selector: 'app-source-list',
  styleUrl: './source-list.scss',
  templateUrl: './source-list.html',
})
export class SourceList {
  private readonly service = inject(ExternalSourcesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly polling = new Set<string>();
  private errorsRequest = 0;

  protected readonly sources = signal<ExternalSource[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly errorMessage = signal(DEFAULT_ERROR);
  protected readonly requesting = signal(false);
  protected readonly errorsFor = signal<string | null>(null);
  protected readonly errors = signal<SyncError[]>([]);
  protected readonly errorTotal = signal(0);
  protected readonly errorsLoading = signal(false);
  private readonly errorsPage = signal(1);

  constructor() {
    this.load();
  }

  protected statusLabel(run: SyncRun): string {
    return STATUS_LABELS[run.status];
  }

  protected isActive(run: SyncRun | null): boolean {
    return isActive(run);
  }

  protected scheduleLabel(source: ExternalSource): string {
    return scheduleLabel(source.dailyAt);
  }

  protected dataDate(source: ExternalSource): string {
    if (source.catalogYear !== null) {
      return `Catálogo ${source.catalogYear}`;
    }
    return source.publishedOn ? formatDateOnly(source.publishedOn) : '—';
  }

  protected upload(source: ExternalSource, input: HTMLInputElement): void {
    const file = input.files?.item(0);
    input.value = '';
    if (!file) {
      return;
    }
    this.request(source.code, this.service.upload(source.code, file));
  }

  protected sync(source: ExternalSource): void {
    this.request(source.code, this.service.requestSync(source.code));
  }

  protected toggleErrors(source: ExternalSource): void {
    const run = source.lastRun;
    if (!run) {
      return;
    }
    if (this.errorsFor() === run.id) {
      this.errorsFor.set(null);
      this.errorsLoading.set(false);
      this.errorsRequest++;
      return;
    }

    this.failed.set(false);
    this.errorsFor.set(run.id);
    this.errors.set([]);
    this.errorTotal.set(0);
    this.errorsPage.set(1);
    this.fetchErrors(source.code, run.id, 1, false, ++this.errorsRequest);
  }

  protected loadMoreErrors(source: ExternalSource): void {
    const run = source.lastRun;
    if (!run || this.errorsFor() !== run.id || this.errorsLoading()) {
      return;
    }
    this.fetchErrors(source.code, run.id, this.errorsPage() + 1, true, this.errorsRequest);
  }

  private fetchErrors(
    code: string,
    runId: string,
    page: number,
    append: boolean,
    generation: number,
  ): void {
    this.errorsLoading.set(true);
    this.service.listErrors(code, runId, page, ERROR_PAGE_SIZE).subscribe({
      next: (result) => {
        if (generation !== this.errorsRequest || this.errorsFor() !== runId) {
          return;
        }
        this.errorsPage.set(page);
        this.errors.update((current) => (append ? [...current, ...result.items] : result.items));
        this.errorTotal.set(result.total);
        this.errorsLoading.set(false);
      },
      error: (error: unknown) => {
        if (generation !== this.errorsRequest || this.errorsFor() !== runId) {
          return;
        }
        this.errorsLoading.set(false);
        if (!append) {
          this.errorsFor.set(null);
        }
        this.showError(error);
      },
    });
  }

  private request(code: string, request: Observable<SyncRun>): void {
    this.failed.set(false);
    this.requesting.set(true);
    this.errorsFor.set(null);
    request.subscribe({
      next: (run) => {
        this.requesting.set(false);
        this.updateRun(code, run);
        this.poll(code, run);
      },
      error: (error: unknown) => {
        this.requesting.set(false);
        this.showError(error);
      },
    });
  }

  private showError(error: unknown): void {
    const detail = error instanceof HttpErrorResponse ? error.error?.detail : undefined;
    this.errorMessage.set(typeof detail === 'string' ? detail : DEFAULT_ERROR);
    this.failed.set(true);
  }

  private load(): void {
    this.service.list().subscribe({
      next: (sources) => {
        this.sources.set(sources);
        this.loading.set(false);
        for (const source of sources) {
          if (source.lastRun && isActive(source.lastRun)) {
            this.poll(source.code, source.lastRun);
          }
        }
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  private poll(code: string, run: SyncRun): void {
    if (this.polling.has(code) || !isActive(run)) {
      return;
    }
    this.polling.add(code);
    timer(POLL_INTERVAL_MS, POLL_INTERVAL_MS)
      .pipe(
        switchMap(() => this.service.getRun(code, run.id)),
        tap((current) => this.updateRun(code, current)),
        takeWhile((current) => isActive(current), true),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        error: () => {
          this.polling.delete(code);
          this.load();
        },
        complete: () => {
          this.polling.delete(code);
          this.load();
        },
      });
  }

  private updateRun(code: string, run: SyncRun): void {
    this.sources.update((sources) =>
      sources.map((source) => (source.code === code ? { ...source, lastRun: run } : source)),
    );
  }
}
