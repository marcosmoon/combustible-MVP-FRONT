import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, switchMap, takeWhile, tap, timer } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ExternalSource, SyncRun, SyncStatus } from '../external-source.model';
import { ExternalSourcesService } from '../external-sources.service';

const POLL_INTERVAL_MS = 3000;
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

  protected readonly sources = signal<ExternalSource[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly errorMessage = signal(DEFAULT_ERROR);
  protected readonly requesting = signal(false);

  constructor() {
    this.load();
  }

  protected statusLabel(run: SyncRun): string {
    return STATUS_LABELS[run.status];
  }

  protected isActive(run: SyncRun | null): boolean {
    return isActive(run);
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

  private request(code: string, request: Observable<SyncRun>): void {
    this.failed.set(false);
    this.requesting.set(true);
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
        error: (error: unknown) => {
          this.polling.delete(code);
          this.showError(error);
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
