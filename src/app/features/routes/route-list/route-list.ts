import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { PagedResponse } from '../../../shared/models/paged-response';
import { ConfirmDialog } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { FleetRoute, RouteQuery } from '../route.model';
import { RoutesService } from '../routes.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
const MINUTES_PER_HOUR = 60;

/** Presentation only: "Xh Ym" from one hour up, "N min" below, null when there is no estimate. */
function formatDuration(minutes: number | null): string | null {
  if (minutes === null) {
    return null;
  }
  return minutes >= MINUTES_PER_HOUR
    ? `${Math.floor(minutes / MINUTES_PER_HOUR)}h ${minutes % MINUTES_PER_HOUR}m`
    : `${minutes} min`;
}

@Component({
  imports: [ApiErrorNotice, ConfirmDialog, DataTable, PageHeader, Pagination, RouterLink],
  selector: 'app-route-list',
  templateUrl: './route-list.html',
})
export class RouteList {
  private readonly service = inject(RoutesService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Rutas de ${name}` : 'Rutas';
  });
  private readonly router = inject(Router);
  private readonly searchInput = new Subject<string>();

  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly statusError = signal<string | null>(null);
  protected readonly confirming = signal<FleetRoute | null>(null);
  protected readonly savingStatus = signal(false);

  protected readonly query = computed<RouteQuery>(() => ({
    search: this.search() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly routes = rxResource({
    params: () => ({ query: this.query(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.list(params.query),
  });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<FleetRoute> | undefined,
    PagedResponse<FleetRoute> | undefined
  >({
    source: () => (this.routes.hasValue() ? this.routes.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.routes.error() !== undefined);

  protected readonly columns: TableColumn<FleetRoute>[] = [
    { id: 'name', header: 'Nombre', value: (r) => r.name },
    { id: 'origin', header: 'Origen', value: (r) => r.originName },
    { id: 'destination', header: 'Destino', value: (r) => r.destinationName },
    {
      id: 'distance',
      header: 'Distancia (km)',
      value: (r) => r.distanceKm,
      format: 'number',
      align: 'end',
    },
    {
      id: 'duration',
      header: 'Duración',
      value: (r) => formatDuration(r.estimatedMinutes),
      align: 'end',
    },
    {
      id: 'status',
      header: 'Estado',
      value: (r) => (r.active ? 'Activa' : 'Baja'),
      format: 'badge',
      tone: (r) => (r.active ? 'success' : 'warning'),
    },
    {
      id: 'stops',
      header: 'Paradas',
      value: (r) => r.stops.map((s) => s.locationName).join(', ') || null,
    },
    {
      id: 'tolls',
      header: 'Casetas',
      value: (r) => r.tollAmount,
      format: 'currency',
      align: 'end',
    },
  ];
  protected readonly actions: TableAction<FleetRoute>[] = [
    { id: 'edit', label: 'Editar' },
    { id: 'deactivate', label: 'Dar de baja', variant: 'danger', visible: (r) => r.active },
    { id: 'reactivate', label: 'Reactivar', visible: (r) => !r.active },
  ];
  protected readonly trackById = (route: FleetRoute): string => route.id;

  constructor() {
    this.searchInput
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((text) => {
        this.search.set(text.trim());
        this.page.set(1);
      });
  }

  protected onSearchInput(value: string): void {
    this.searchInput.next(value);
  }

  protected onAction(event: TableActionEvent<FleetRoute>): void {
    if (event.actionId === 'edit') {
      void this.router.navigate(['/routes', event.row.id]);
      return;
    }

    if (event.actionId === 'deactivate') {
      this.statusError.set(null);
      this.confirming.set(event.row);
      return;
    }

    if (event.actionId === 'reactivate') {
      this.changeStatus(event.row, true);
    }
  }

  protected confirmDeactivate(): void {
    const route = this.confirming();
    if (route) {
      this.changeStatus(route, false);
    }
  }

  protected cancelDeactivate(): void {
    this.confirming.set(null);
  }

  private changeStatus(route: FleetRoute, active: boolean): void {
    if (this.savingStatus()) {
      return;
    }
    this.savingStatus.set(true);
    this.statusError.set(null);
    this.service.setStatus(route.id, { active }).subscribe({
      next: () => {
        this.savingStatus.set(false);
        this.confirming.set(null);
        this.routes.reload();
      },
      error: (error: unknown) => {
        this.savingStatus.set(false);
        this.confirming.set(null);
        const fallback = active
          ? 'No se pudo reactivar la ruta. Intenta de nuevo.'
          : 'No se pudo dar de baja la ruta. Intenta de nuevo.';
        this.statusError.set(toSaveError(error, [], fallback).message ?? fallback);
      },
    });
  }
}
