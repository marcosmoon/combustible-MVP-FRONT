import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { FuelStation, Paged, StationQuery } from '../station.model';
import { StationsService } from '../stations.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [ApiErrorNotice, DataTable, PageHeader, Pagination],
  selector: 'app-station-list',
  styleUrl: './station-list.scss',
  templateUrl: './station-list.html',
})
export class StationList {
  private readonly service = inject(StationsService);
  private readonly router = inject(Router);
  private readonly searchInput = new Subject<string>();

  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly query = computed<StationQuery>(() => ({
    search: this.search() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly stations = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.service.list(params),
  });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    Paged<FuelStation> | undefined,
    Paged<FuelStation> | undefined
  >({
    source: () => (this.stations.hasValue() ? this.stations.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.stations.error() !== undefined);

  protected readonly columns: TableColumn<FuelStation>[] = [
    { id: 'name', header: 'Nombre', value: (station) => station.name },
    { id: 'creId', header: 'Permiso', value: (station) => station.creId },
    { id: 'placeId', header: 'place_id', value: (station) => station.placeId },
    {
      id: 'location',
      header: 'Ubicación (lat, lon)',
      value: (station) =>
        station.latitude === null ? null : `${station.latitude}, ${station.longitude}`,
    },
  ];
  protected readonly actions: TableAction<FuelStation>[] = [{ id: 'prices', label: 'Ver precios' }];
  protected readonly trackById = (station: FuelStation): string => station.id;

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

  protected onAction(event: TableActionEvent<FuelStation>): void {
    void this.router.navigate(['/stations-and-prices/stations', event.row.id]);
  }
}
