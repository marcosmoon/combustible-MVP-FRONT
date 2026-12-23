import { Component, computed, inject, linkedSignal, output, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import {
  FuelStation,
  Paged,
  STATION_ORIGIN_LABELS,
  StationQuery,
} from '../../stations-and-prices/stations/station.model';
import { StationsService } from '../../stations-and-prices/stations/stations.service';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [ApiErrorNotice, DataTable, Pagination],
  selector: 'app-station-picker',
  styleUrl: './station-picker.scss',
  templateUrl: './station-picker.html',
})
export class StationPicker {
  private readonly service = inject(StationsService);
  private readonly searchInput = new Subject<string>();

  readonly picked = output<FuelStation>();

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
    { id: 'name', header: 'Estación', value: (station) => station.name },
    { id: 'zone', header: 'Zona', value: (station) => station.zoneName ?? 'Sin zona' },
    { id: 'state', header: 'Entidad', value: (station) => station.stateName },
    {
      id: 'origin',
      header: 'Origen del dato',
      value: (station) => STATION_ORIGIN_LABELS[station.origin],
    },
  ];
  protected readonly actions: TableAction<FuelStation>[] = [
    { id: 'pick', label: 'Elegir', ariaLabel: (station) => `Elegir ${station.name}` },
  ];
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
    if (event.actionId === 'pick') {
      this.picked.emit(event.row);
    }
  }
}
