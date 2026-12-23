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
import { Location, LocationQuery } from '../location.model';
import { LocationsService } from '../locations.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [ApiErrorNotice, ConfirmDialog, DataTable, PageHeader, Pagination, RouterLink],
  selector: 'app-location-list',
  styleUrl: './location-list.scss',
  templateUrl: './location-list.html',
})
export class LocationList {
  private readonly service = inject(LocationsService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Ubicaciones de ${name}` : 'Ubicaciones';
  });
  private readonly router = inject(Router);
  private readonly searchInput = new Subject<string>();

  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly statusError = signal<string | null>(null);
  protected readonly confirming = signal<Location | null>(null);
  protected readonly savingStatus = signal(false);

  protected readonly query = computed<LocationQuery>(() => ({
    search: this.search() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly locations = rxResource({
    params: () => ({ query: this.query(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.list(params.query),
  });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<Location> | undefined,
    PagedResponse<Location> | undefined
  >({
    source: () => (this.locations.hasValue() ? this.locations.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.locations.error() !== undefined);

  protected readonly columns: TableColumn<Location>[] = [
    { id: 'name', header: 'Nombre', value: (l) => l.name },
    { id: 'state', header: 'Estado', value: (l) => l.state },
    { id: 'municipality', header: 'Municipio', value: (l) => l.municipality },
    { id: 'address', header: 'Dirección', value: (l) => l.address },
    {
      id: 'status',
      header: 'Situación',
      value: (l) => (l.active ? 'Activa' : 'Baja'),
      format: 'badge',
      tone: (l) => (l.active ? 'success' : 'info'),
    },
  ];
  protected readonly actions: TableAction<Location>[] = [
    { id: 'edit', label: 'Editar' },
    { id: 'deactivate', label: 'Dar de baja', variant: 'danger', visible: (l) => l.active },
    { id: 'reactivate', label: 'Reactivar', visible: (l) => !l.active },
  ];
  protected readonly trackById = (item: Location): string => item.id;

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

  protected onAction(event: TableActionEvent<Location>): void {
    if (event.actionId === 'edit') {
      void this.router.navigate(['/locations', event.row.id]);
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
    const item = this.confirming();
    if (item) {
      this.changeStatus(item, false);
    }
  }

  protected cancelDeactivate(): void {
    this.confirming.set(null);
  }

  private changeStatus(item: Location, active: boolean): void {
    if (this.savingStatus()) {
      return;
    }
    this.savingStatus.set(true);
    this.statusError.set(null);
    this.service.setStatus(item.id, { active }).subscribe({
      next: () => {
        this.savingStatus.set(false);
        this.confirming.set(null);
        this.locations.reload();
      },
      error: (error: unknown) => {
        this.savingStatus.set(false);
        this.confirming.set(null);
        const fallback = active
          ? 'No se pudo reactivar la ubicación. Intenta de nuevo.'
          : 'No se pudo dar de baja la ubicación. Intenta de nuevo.';
        this.statusError.set(toSaveError(error, [], fallback).message ?? fallback);
      },
    });
  }
}
