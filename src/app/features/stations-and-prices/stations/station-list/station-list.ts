import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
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
import { FuelStation, Paged, STATION_ORIGIN_LABELS, StationQuery } from '../station.model';
import { StationsService } from '../stations.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [ApiErrorNotice, DataTable, PageHeader, Pagination, RouterLink],
  selector: 'app-station-list',
  styleUrl: './station-list.scss',
  templateUrl: './station-list.html',
})
export class StationList {
  private readonly service = inject(StationsService);
  private readonly router = inject(Router);
  private readonly searchInput = new Subject<string>();

  protected readonly search = signal('');
  protected readonly withoutZone = signal(false);
  protected readonly page = signal(1);
  protected readonly query = computed<StationQuery>(() => ({
    search: this.search() || undefined,
    withoutZone: this.withoutZone() || undefined,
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
  protected readonly emptyText = computed(() => {
    if (this.withoutZone()) {
      return 'No hay estaciones sin zona.';
    }
    if (this.search()) {
      return 'No hay estaciones que coincidan con la búsqueda.';
    }
    return 'No hay estaciones. Sincroniza CNE o registra una estación manual.';
  });

  protected readonly columns: TableColumn<FuelStation>[] = [
    { id: 'name', header: 'Nombre', value: (station) => station.name },
    { id: 'creId', header: 'Permiso', value: (station) => station.creId },
    { id: 'placeId', header: 'place_id', value: (station) => station.placeId },
    {
      id: 'location',
      header: 'Ubicación (lat, lon)',
      value: (station) =>
        station.latitude === null || station.longitude === null
          ? null
          : `${station.latitude}, ${station.longitude}`,
    },
    { id: 'stateName', header: 'Estado', value: (station) => station.stateName },
    { id: 'municipalityName', header: 'Municipio', value: (station) => station.municipalityName },
    {
      id: 'zone',
      header: 'Zona',
      value: (station) => station.zoneName ?? 'Sin zona',
    },
    {
      id: 'origin',
      header: 'Origen del dato',
      value: (station) => STATION_ORIGIN_LABELS[station.origin],
    },
  ];
  protected readonly actions: TableAction<FuelStation>[] = [{ id: 'detail', label: 'Ver detalle' }];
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

  protected onWithoutZoneChange(value: boolean): void {
    this.withoutZone.set(value);
    this.page.set(1);
  }

  protected onAction(event: TableActionEvent<FuelStation>): void {
    void this.router.navigate(['/stations-and-prices/stations', event.row.id]);
  }
}
